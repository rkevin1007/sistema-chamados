from enum import StrEnum


class Prioridade(StrEnum):
    baixa = "baixa"
    media = "media"
    alta = "alta"


class StatusChamado(StrEnum):
    aberto = "aberto"
    em_andamento = "em_andamento"
    resolvido = "resolvido"
