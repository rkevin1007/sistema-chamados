from enum import StrEnum


class Perfil(StrEnum):
    cliente = "cliente"
    tecnico = "tecnico"
    admin = "admin"


class Prioridade(StrEnum):
    baixa = "baixa"
    media = "media"
    alta = "alta"


class Categoria(StrEnum):
    """O motivo do chamado, escolhido pelo cliente. Indica ao técnico por onde começar."""

    sem_internet = "sem_internet"
    internet_lenta = "internet_lenta"
    configuracao = "configuracao"
    visita = "visita"
    outro = "outro"


class StatusChamado(StrEnum):
    aberto = "aberto"
    em_andamento = "em_andamento"
    resolvido = "resolvido"
