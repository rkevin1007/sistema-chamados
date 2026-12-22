from enum import StrEnum


class Perfil(StrEnum):
    cliente = "cliente"
    tecnico = "tecnico"
    admin = "admin"


class Prioridade(StrEnum):
    baixa = "baixa"
    media = "media"
    alta = "alta"


class StatusChamado(StrEnum):
    aberto = "aberto"
    em_andamento = "em_andamento"
    resolvido = "resolvido"
