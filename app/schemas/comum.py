from datetime import UTC, datetime
from math import ceil
from typing import Annotated

from pydantic import AfterValidator, BaseModel


def _como_utc(valor: datetime) -> datetime:
    return valor.replace(tzinfo=UTC) if valor.tzinfo is None else valor


# Datas saem da API com fuso (ex.: 2026-12-18T13:00:00Z), para o front
# converter certo para o horário local de quem está vendo.
DataHoraUTC = Annotated[datetime, AfterValidator(_como_utc)]


class Pagina[T](BaseModel):
    """Resposta paginada: os itens da página e os totais para montar a navegação."""

    itens: list[T]
    total: int
    pagina: int
    tamanho: int
    paginas: int

    @classmethod
    def montar(cls, itens: list, total: int, pagina: int, tamanho: int) -> "Pagina[T]":
        return cls(
            itens=itens,
            total=total,
            pagina=pagina,
            tamanho=tamanho,
            paginas=ceil(total / tamanho) if total else 0,
        )
