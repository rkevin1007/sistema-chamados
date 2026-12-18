from datetime import UTC, datetime
from typing import Annotated

from pydantic import AfterValidator


def _como_utc(valor: datetime) -> datetime:
    return valor.replace(tzinfo=UTC) if valor.tzinfo is None else valor


# Datas saem da API com fuso (ex.: 2026-12-18T13:00:00Z), para o front
# converter certo para o horário local de quem está vendo.
DataHoraUTC = Annotated[datetime, AfterValidator(_como_utc)]
