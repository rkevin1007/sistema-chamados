"""Regras da conversa do chamado: quem lê, quem escreve e o que ainda não foi lido."""

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, selectinload

from app.core.erros import Conflito, NaoEncontrado, SemPermissao
from app.models import (
    Chamado,
    Foto,
    LeituraConversa,
    Mensagem,
    StatusChamado,
    Usuario,
)
from app.services import fotos
from app.services.chamados import (
    buscar_chamado,
    contar_nao_lidas,
    participa_da_conversa,
    travar_chamado,
)

LIMITE_POR_BUSCA = 200


def listar_mensagens(
    sessao: Session, usuario: Usuario, chamado_id: int, depois_de: int
) -> list[Mensagem]:
    """Mensagens em ordem. O site pede só as novas, com o id da última que já tem (depois_de)."""
    buscar_chamado(sessao, usuario, chamado_id)  # 404 se o cliente não for o dono
    return list(
        sessao.scalars(
            select(Mensagem)
            .where(Mensagem.chamado_id == chamado_id, Mensagem.id > depois_de)
            .options(selectinload(Mensagem.autor), selectinload(Mensagem.foto))
            .order_by(Mensagem.id)
            .limit(LIMITE_POR_BUSCA)
        )
    )


def _verificar_se_pode_escrever(chamado: Chamado, usuario: Usuario) -> None:
    if chamado.status == StatusChamado.aberto:
        raise Conflito("A conversa abre quando o atendimento começar")
    if chamado.status == StatusChamado.resolvido:
        raise Conflito("Este chamado já foi resolvido e a conversa está encerrada")
    # O cliente fala sempre com uma pessoa só: o técnico responsável.
    if not participa_da_conversa(chamado, usuario):
        raise SemPermissao("Só o técnico responsável pode responder ao cliente")


def enviar_mensagem(sessao: Session, usuario: Usuario, chamado_id: int, texto: str) -> Mensagem:
    travar_chamado(sessao, chamado_id)  # não entra mensagem depois de resolvido
    chamado = buscar_chamado(sessao, usuario, chamado_id)
    _verificar_se_pode_escrever(chamado, usuario)
    mensagem = Mensagem(chamado_id=chamado_id, texto=texto, autor=usuario)
    sessao.add(mensagem)
    sessao.commit()
    return mensagem


def enviar_foto(
    sessao: Session, usuario: Usuario, chamado_id: int, conteudo: bytes, texto: str
) -> Mensagem:
    chamado = buscar_chamado(sessao, usuario, chamado_id)
    _verificar_se_pode_escrever(chamado, usuario)  # antes de gastar tempo com a imagem
    foto = fotos.preparar(conteudo)
    mensagem = Mensagem(chamado_id=chamado_id, texto=texto, autor=usuario, foto=foto)
    sessao.add(mensagem)
    sessao.commit()
    return mensagem


def ler_foto(sessao: Session, usuario: Usuario, chamado_id: int, mensagem_id: int) -> bytes:
    buscar_chamado(sessao, usuario, chamado_id)  # 404 se o cliente não for o dono
    dados = sessao.scalar(
        select(Foto.dados)
        .join(Mensagem, Mensagem.id == Foto.mensagem_id)
        .where(Mensagem.id == mensagem_id, Mensagem.chamado_id == chamado_id)
    )
    if dados is None:
        raise NaoEncontrado("Foto não encontrada")
    return dados


def marcar_lidas(sessao: Session, usuario: Usuario, chamado_id: int, ultima_id: int) -> int:
    """Guarda até onde a pessoa leu e devolve quantas mensagens ainda faltam."""
    chamado = buscar_chamado(sessao, usuario, chamado_id)
    if not participa_da_conversa(chamado, usuario):
        return 0  # quem só acompanha (ex.: admin) não tem mensagens pendentes

    # Nunca passa da última mensagem que existe, para não esconder as próximas.
    ultima_do_chamado = (
        sessao.scalar(select(func.max(Mensagem.id)).where(Mensagem.chamado_id == chamado_id)) or 0
    )
    ate = min(ultima_id, ultima_do_chamado)

    leitura = sessao.get(LeituraConversa, (chamado_id, usuario.id))
    if leitura is None:
        sessao.add(
            LeituraConversa(chamado_id=chamado_id, usuario_id=usuario.id, ultima_lida_id=ate)
        )
    else:
        leitura.ultima_lida_id = max(leitura.ultima_lida_id, ate)
    try:
        sessao.commit()
    except IntegrityError:
        # Duas abas marcaram ao mesmo tempo: a outra já criou a linha. A próxima leitura corrige.
        sessao.rollback()
    return contar_nao_lidas(sessao, usuario, [chamado]).get(chamado_id, 0)
