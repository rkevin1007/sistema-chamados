"""Regras de negócio dos chamados: quem vê o quê, quem pode mudar o status e como."""

from collections.abc import Sequence

from sqlalchemy import and_, case, func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.core.erros import Conflito, NaoEncontrado, SemPermissao
from app.models import (
    Chamado,
    HistoricoStatus,
    LeituraConversa,
    Mensagem,
    Perfil,
    Prioridade,
    SituacaoVisita,
    StatusChamado,
    Usuario,
)
from app.models.tempo import agora_utc, hoje
from app.schemas.chamado import ChamadoCriar
from app.services import prazos

ROTULO_STATUS = {
    StatusChamado.aberto: "Aguardando",
    StatusChamado.em_andamento: "Em atendimento",
    StatusChamado.resolvido: "Resolvido",
}

# Transições permitidas e quais perfis podem fazer cada uma.
# Qualquer outra (ex.: aberto -> resolvido, pulando o atendimento) é recusada com 409.
TRANSICOES: dict[tuple[StatusChamado, StatusChamado], set[Perfil]] = {
    (StatusChamado.aberto, StatusChamado.em_andamento): {Perfil.tecnico, Perfil.admin},
    (StatusChamado.em_andamento, StatusChamado.resolvido): {Perfil.tecnico, Perfil.admin},
    (StatusChamado.resolvido, StatusChamado.aberto): {Perfil.admin},  # reabrir
}

ORDENACOES = {
    "recentes": (Chamado.criado_em.desc(), Chamado.id.desc()),
    "antigos": (Chamado.criado_em.asc(), Chamado.id.asc()),
    # O prazo já considera a prioridade: quem vence antes vem antes. Os resolvidos ficam no fim.
    "urgencia": (
        case((Chamado.status == StatusChamado.resolvido, 1), else_=0),
        Chamado.prazo.asc(),
        Chamado.id.asc(),
    ),
}

# Carrega cliente, técnico e visitas junto com a lista (3 consultas extras no total),
# em vez de 1 consulta por chamado (o famoso problema "N+1").
_RELACIONADOS = (
    selectinload(Chamado.cliente),
    selectinload(Chamado.tecnico),
    selectinload(Chamado.visitas),
)


def _registrar_historico(
    chamado: Chamado, usuario: Usuario, anterior: StatusChamado | None, novo: StatusChamado
) -> None:
    chamado.historico.append(
        HistoricoStatus(
            usuario_id=usuario.id,
            status_anterior=anterior,
            status_novo=novo,
            criado_em=agora_utc(),  # já aqui, porque o prazo conta a partir desta hora
        )
    )


def mudar_status(chamado: Chamado, usuario: Usuario, novo: StatusChamado) -> None:
    _registrar_historico(chamado, usuario, chamado.status, novo)
    chamado.status = novo
    if novo == StatusChamado.aberto:  # reabrir
        prazos.recalcular(chamado)  # recomeça a contagem
        chamado.nota = chamado.comentario_nota = None  # a nota era do atendimento anterior
        # Continua com o mesmo técnico. Se a conta dele foi desativada, volta para a fila.
        if chamado.tecnico and not chamado.tecnico.ativo:
            chamado.tecnico_id = None


def participa_da_conversa(chamado: Chamado, usuario: Usuario) -> bool:
    """A conversa é entre duas pessoas: o cliente dono do chamado e o técnico responsável."""
    return usuario.id in (chamado.cliente_id, chamado.tecnico_id)


def contar_nao_lidas(
    sessao: Session, usuario: Usuario, chamados: Sequence[Chamado]
) -> dict[int, int]:
    """{id do chamado: mensagens não lidas}, numa consulta só para a lista inteira."""
    ids = [c.id for c in chamados if participa_da_conversa(c, usuario)]
    if not ids:
        return {}
    linhas = sessao.execute(
        select(Mensagem.chamado_id, func.count())
        .outerjoin(
            LeituraConversa,
            and_(
                LeituraConversa.chamado_id == Mensagem.chamado_id,
                LeituraConversa.usuario_id == usuario.id,
            ),
        )
        .where(
            Mensagem.chamado_id.in_(ids),
            Mensagem.autor_id != usuario.id,
            Mensagem.id > func.coalesce(LeituraConversa.ultima_lida_id, 0),
        )
        .group_by(Mensagem.chamado_id)
    ).all()
    return {chamado_id: quantidade for chamado_id, quantidade in linhas}


def _preencher_nao_lidas(sessao: Session, usuario: Usuario, chamados: Sequence[Chamado]) -> None:
    contagem = contar_nao_lidas(sessao, usuario, chamados)
    for chamado in chamados:
        chamado.nao_lidas = contagem.get(chamado.id, 0)


def _preencher_ultima_mensagem(sessao: Session, chamados: Sequence[Chamado]) -> None:
    """A mensagem mais recente de cada chamado, numa consulta só para a lista inteira."""
    mais_recentes = (
        select(func.max(Mensagem.id))
        .where(Mensagem.chamado_id.in_([c.id for c in chamados]))
        .group_by(Mensagem.chamado_id)
    )
    mensagens = sessao.scalars(
        select(Mensagem)
        .where(Mensagem.id.in_(mais_recentes))
        .options(selectinload(Mensagem.autor), selectinload(Mensagem.foto))
    )
    por_chamado = {m.chamado_id: m for m in mensagens}
    for chamado in chamados:
        chamado.ultima_mensagem = por_chamado.get(chamado.id)


def abrir_chamado(sessao: Session, cliente: Usuario, dados: ChamadoCriar) -> Chamado:
    chamado = Chamado(**dados.model_dump(), status=StatusChamado.aberto, cliente_id=cliente.id)
    _registrar_historico(chamado, cliente, None, StatusChamado.aberto)
    prazos.recalcular(chamado)
    sessao.add(chamado)
    sessao.commit()
    return buscar_chamado(sessao, cliente, chamado.id)


def listar_chamados(
    sessao: Session,
    usuario: Usuario,
    *,
    status: StatusChamado | None,
    prioridade: Prioridade | None,
    busca: str | None,
    meus: bool,
    vencidos: bool = False,
    ordenar: str,
    pagina: int,
    tamanho: int,
) -> tuple[list[Chamado], int]:
    consulta = select(Chamado)

    # Cliente só enxerga os próprios chamados, sempre: a regra fica no back-end.
    if usuario.perfil == Perfil.cliente:
        consulta = consulta.where(Chamado.cliente_id == usuario.id)
    elif meus:
        consulta = consulta.where(Chamado.tecnico_id == usuario.id)

    if status:
        consulta = consulta.where(Chamado.status == status)
    if prioridade:
        consulta = consulta.where(Chamado.prioridade == prioridade)
    if vencidos:
        consulta = consulta.where(
            Chamado.status != StatusChamado.resolvido, Chamado.prazo < agora_utc()
        )
    if busca and busca.strip():
        termo = busca.strip()
        condicoes = [Chamado.titulo.ilike(f"%{termo}%"), Chamado.descricao.ilike(f"%{termo}%")]
        numero = termo.upper().removeprefix("CH-")
        if numero.isdigit():
            condicoes.append(Chamado.id == int(numero))
        consulta = consulta.where(or_(*condicoes))

    total = sessao.scalar(select(func.count()).select_from(consulta.subquery())) or 0
    itens = sessao.scalars(
        consulta.options(*_RELACIONADOS)
        .order_by(*ORDENACOES[ordenar])
        .offset((pagina - 1) * tamanho)
        .limit(tamanho)
    ).all()
    _preencher_nao_lidas(sessao, usuario, itens)
    _preencher_ultima_mensagem(sessao, itens)
    return list(itens), total


def buscar_chamado(sessao: Session, usuario: Usuario, chamado_id: int) -> Chamado:
    chamado = sessao.scalar(
        select(Chamado)
        .where(Chamado.id == chamado_id)
        .options(
            *_RELACIONADOS,
            selectinload(Chamado.historico).selectinload(HistoricoStatus.usuario),
            selectinload(Chamado.ordens),
        )
        .execution_options(populate_existing=True)
    )
    # Para o cliente, chamado de outra pessoa responde 404 (e não 403):
    # assim ninguém descobre quais números de chamado existem.
    if chamado is None or (usuario.perfil == Perfil.cliente and chamado.cliente_id != usuario.id):
        raise NaoEncontrado("Chamado não encontrado")
    _preencher_nao_lidas(sessao, usuario, [chamado])
    _preencher_ultima_mensagem(sessao, [chamado])
    return chamado


def travar_chamado(sessao: Session, chamado_id: int) -> None:
    """Uma mudança por vez em cada chamado (SELECT ... FOR UPDATE).

    Se dois técnicos clicam em "Assumir" juntos, o segundo espera aqui até o primeiro
    gravar. Só depois lê o chamado, vê que já tem responsável e recebe o aviso. A trava
    sai sozinha no commit, ou no fim da requisição se algo der errado.
    """
    sessao.execute(select(Chamado.id).where(Chamado.id == chamado_id).with_for_update())


def assumir_chamado(sessao: Session, usuario: Usuario, chamado_id: int) -> Chamado:
    """O técnico vira o responsável. Se o chamado estava aguardando, o atendimento começa."""
    travar_chamado(sessao, chamado_id)
    chamado = buscar_chamado(sessao, usuario, chamado_id)
    if chamado.status == StatusChamado.resolvido:
        raise Conflito(
            "Chamado resolvido não pode ser assumido. Peça ao administrador para reabrir"
        )
    if chamado.tecnico_id == usuario.id:
        raise Conflito("Você já é o técnico responsável por este chamado")
    if chamado.tecnico_id is not None and usuario.perfil != Perfil.admin:
        raise Conflito(f"Este chamado já está com {chamado.tecnico.nome}")

    chamado.tecnico_id = usuario.id
    if chamado.status == StatusChamado.aberto:
        mudar_status(chamado, usuario, StatusChamado.em_andamento)
    sessao.commit()
    return buscar_chamado(sessao, usuario, chamado_id)


def _encerrar_visita(chamado: Chamado) -> None:
    """Ao resolver: a visita confirmada que já teve seu dia aconteceu; a futura é cancelada."""
    visita = chamado.visita
    if visita is None or not visita.ativa:
        return
    aconteceu = visita.situacao == SituacaoVisita.confirmada and visita.data <= hoje()
    visita.situacao = SituacaoVisita.realizada if aconteceu else SituacaoVisita.cancelada


def atualizar_status(
    sessao: Session, usuario: Usuario, chamado_id: int, novo: StatusChamado
) -> Chamado:
    travar_chamado(sessao, chamado_id)
    chamado = buscar_chamado(sessao, usuario, chamado_id)
    atual = chamado.status

    if novo == atual:
        raise Conflito(f"O chamado já está como “{ROTULO_STATUS[novo]}”")
    perfis_permitidos = TRANSICOES.get((atual, novo))
    if perfis_permitidos is None:
        raise Conflito(
            f"Não é possível passar de “{ROTULO_STATUS[atual]}” para “{ROTULO_STATUS[novo]}”"
        )
    if usuario.perfil not in perfis_permitidos:
        raise SemPermissao("Só o administrador pode reabrir um chamado resolvido")
    if (
        usuario.perfil == Perfil.tecnico
        and chamado.tecnico_id is not None
        and chamado.tecnico_id != usuario.id
    ):
        raise SemPermissao("Este chamado está com outro técnico")

    # Quem inicia o atendimento de um chamado sem responsável passa a ser o responsável.
    if novo == StatusChamado.em_andamento and chamado.tecnico_id is None:
        chamado.tecnico_id = usuario.id

    if novo == StatusChamado.resolvido:
        _encerrar_visita(chamado)

    mudar_status(chamado, usuario, novo)
    sessao.commit()
    return buscar_chamado(sessao, usuario, chamado_id)
