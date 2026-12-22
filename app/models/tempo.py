from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

from app.core.config import configuracoes


def agora_utc() -> datetime:
    """Data e hora atual em UTC, sem fuso (o MySQL DATETIME não guarda fuso)."""
    return datetime.now(UTC).replace(tzinfo=None)


def hoje() -> date:
    """O dia de hoje onde o provedor atende. Em UTC, às 21h de Brasília já seria amanhã."""
    return datetime.now(ZoneInfo(configuracoes.fuso_horario)).date()
