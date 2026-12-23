from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

from app.core.config import configuracoes


def agora_utc() -> datetime:
    """Data e hora atual em UTC, sem fuso (o MySQL DATETIME não guarda fuso).

    Sem frações de segundo, que ele também não guarda: em vez de cortar, o MySQL arredonda,
    e o horário gravado poderia ficar meio segundo no futuro.
    """
    return datetime.now(UTC).replace(tzinfo=None, microsecond=0)


def hoje() -> date:
    """O dia de hoje onde o provedor atende. Em UTC, às 21h de Brasília já seria amanhã."""
    return datetime.now(ZoneInfo(configuracoes.fuso_horario)).date()
