"""Importa todos os modelos: o Alembic precisa deles registrados no Base.metadata."""

from app.models.chamado import Chamado, HistoricoStatus
from app.models.enums import Categoria, Perfil, Prioridade, StatusChamado
from app.models.mensagem import LeituraConversa, Mensagem
from app.models.usuario import Usuario

__all__ = [
    "Categoria",
    "Chamado",
    "HistoricoStatus",
    "LeituraConversa",
    "Mensagem",
    "Perfil",
    "Prioridade",
    "StatusChamado",
    "Usuario",
]
