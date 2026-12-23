"""Prazo de atendimento: até quando cada chamado precisa estar resolvido."""

from datetime import UTC, datetime, time, timedelta
from zoneinfo import ZoneInfo

from app.core.config import configuracoes
from app.models import Chamado, Periodo, Prioridade, SituacaoVisita, StatusChamado, Visita

HORAS = {
    Prioridade.alta: configuracoes.prazo_alta_horas,
    Prioridade.media: configuracoes.prazo_media_horas,
    Prioridade.baixa: configuracoes.prazo_baixa_horas,
}
FIM_DO_PERIODO = {Periodo.manha: time(12), Periodo.tarde: time(18)}


def fim_da_visita(visita: Visita) -> datetime:
    """A visita é marcada na hora local; o banco guarda tudo em UTC."""
    local = datetime.combine(
        visita.data, FIM_DO_PERIODO[visita.periodo], ZoneInfo(configuracoes.fuso_horario)
    )
    return local.astimezone(UTC).replace(tzinfo=None)


def recalcular(chamado: Chamado) -> None:
    """Conta a partir da última vez que o chamado foi aberto (reabrir recomeça a contagem).

    Se o cliente aceitou uma visita para depois disso, vale o fim do período combinado.
    Chame sempre que o chamado for aberto ou a visita mudar.
    """
    aberturas = [h.criado_em for h in chamado.historico if h.status_novo == StatusChamado.aberto]
    prazo = aberturas[-1] + timedelta(hours=HORAS[chamado.prioridade])

    visita = chamado.visita
    if visita and visita.situacao in (SituacaoVisita.confirmada, SituacaoVisita.realizada):
        prazo = max(prazo, fim_da_visita(visita))
    chamado.prazo = prazo
