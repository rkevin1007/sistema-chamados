"""Indicadores do painel do administrador, calculados com consultas agregadas (GROUP BY)."""

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.models import Chamado, HistoricoStatus, Perfil, Prioridade, StatusChamado, Usuario
from app.models.tempo import agora_utc
from app.schemas.indicadores import DesempenhoTecnico, Indicadores


def _arredondar(media) -> float | None:
    """O MySQL devolve a média como Decimal, e o SQLite como float."""
    return None if media is None else round(float(media), 1)


def calcular_indicadores(sessao: Session) -> Indicadores:
    # Uma consulta só: SELECT prioridade, status, COUNT(*) ... GROUP BY prioridade, status
    linhas = sessao.execute(
        select(Chamado.prioridade, Chamado.status, func.count()).group_by(
            Chamado.prioridade, Chamado.status
        )
    ).all()

    matriz = {p: {s: 0 for s in StatusChamado} for p in Prioridade}
    for prioridade, status, quantidade in linhas:
        matriz[prioridade][status] = quantidade

    por_status = {s: sum(matriz[p][s] for p in Prioridade) for s in StatusChamado}
    por_prioridade = {p: sum(matriz[p].values()) for p in Prioridade}
    total = sum(por_status.values())

    sem_tecnico = sessao.scalar(
        select(func.count())
        .select_from(Chamado)
        .where(Chamado.tecnico_id.is_(None), Chamado.status != StatusChamado.resolvido)
    )

    # Tempo de resolução: da abertura até o registro de "resolvido" no histórico.
    resolucoes = sessao.execute(
        select(Chamado.criado_em, Chamado.prazo, func.max(HistoricoStatus.criado_em))
        .join(HistoricoStatus, HistoricoStatus.chamado_id == Chamado.id)
        .where(
            Chamado.status == StatusChamado.resolvido,
            HistoricoStatus.status_novo == StatusChamado.resolvido,
        )
        .group_by(Chamado.id, Chamado.criado_em, Chamado.prazo)
    ).all()
    tempo_medio = no_prazo = None
    if resolucoes:
        segundos = sum((fim - inicio).total_seconds() for inicio, _, fim in resolucoes)
        tempo_medio = round(segundos / len(resolucoes) / 3600, 1)
        cumpridos = sum(fim <= prazo for _, prazo, fim in resolucoes)
        no_prazo = round(cumpridos / len(resolucoes) * 100, 1)

    vencidos = sessao.scalar(
        select(func.count())
        .select_from(Chamado)
        .where(Chamado.status != StatusChamado.resolvido, Chamado.prazo < agora_utc())
    )

    # AVG e COUNT ignoram os chamados sem nota.
    nota_media, avaliacoes = sessao.execute(
        select(func.avg(Chamado.nota), func.count(Chamado.nota))
    ).one()

    # Carga de cada técnico: SUM(CASE ...) conta por status numa consulta só.
    tecnicos = sessao.execute(
        select(
            Usuario.id,
            Usuario.nome,
            func.coalesce(
                func.sum(case((Chamado.status == StatusChamado.em_andamento, 1), else_=0)), 0
            ),
            func.coalesce(
                func.sum(case((Chamado.status == StatusChamado.resolvido, 1), else_=0)), 0
            ),
            func.avg(Chamado.nota),
        )
        .outerjoin(Chamado, Chamado.tecnico_id == Usuario.id)
        .where(Usuario.perfil == Perfil.tecnico, Usuario.ativo.is_(True))
        .group_by(Usuario.id, Usuario.nome)
        .order_by(Usuario.nome)
    ).all()

    return Indicadores(
        total=total,
        por_status=por_status,
        por_prioridade=por_prioridade,
        matriz=matriz,
        taxa_resolucao=round(por_status[StatusChamado.resolvido] / total * 100, 1) if total else 0,
        alta_prioridade_aguardando=matriz[Prioridade.alta][StatusChamado.aberto],
        sem_tecnico=sem_tecnico or 0,
        tempo_medio_resolucao_horas=tempo_medio,
        vencidos=vencidos or 0,
        resolvidos_no_prazo=no_prazo,
        nota_media=_arredondar(nota_media),
        avaliacoes=avaliacoes,
        tecnicos=[
            DesempenhoTecnico(
                id=i, nome=n, em_andamento=a, resolvidos=r, nota_media=_arredondar(media)
            )
            for i, n, a, r, media in tecnicos
        ],
    )
