from datetime import UTC, datetime


def agora_utc() -> datetime:
    """Data e hora atual em UTC, sem fuso (o MySQL DATETIME não guarda fuso)."""
    return datetime.now(UTC).replace(tzinfo=None)
