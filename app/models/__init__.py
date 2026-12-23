"""Importa todos os modelos: o Alembic precisa deles registrados no Base.metadata."""

from app.models.chamado import Chamado, HistoricoStatus
from app.models.enums import (
    Categoria,
    Perfil,
    Periodo,
    Prioridade,
    SituacaoVisita,
    StatusChamado,
)
from app.models.foto import Foto
from app.models.mensagem import LeituraConversa, Mensagem
from app.models.ordem import FotoOrdem, OrdemServico
from app.models.resposta import RespostaPronta
from app.models.tentativa import Tentativa
from app.models.usuario import Usuario
from app.models.visita import Visita

__all__ = [
    "Categoria",
    "Chamado",
    "Foto",
    "FotoOrdem",
    "HistoricoStatus",
    "LeituraConversa",
    "Mensagem",
    "OrdemServico",
    "Perfil",
    "Periodo",
    "Prioridade",
    "RespostaPronta",
    "SituacaoVisita",
    "StatusChamado",
    "Tentativa",
    "Usuario",
    "Visita",
]
