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


class Periodo(StrEnum):
    manha = "manha"
    tarde = "tarde"


class SituacaoVisita(StrEnum):
    proposta = "proposta"  # o técnico sugeriu e o cliente ainda não respondeu
    confirmada = "confirmada"
    recusada = "recusada"  # o cliente pediu outra data
    cancelada = "cancelada"  # o técnico desmarcou ou propôs outra no lugar
    realizada = "realizada"  # o chamado foi resolvido no dia da visita ou depois
