"""Importa todos os modelos: o Alembic precisa deles registrados no Base.metadata."""

from app.models.chamado import Chamado, HistoricoStatus
from app.models.enums import Perfil, Prioridade, StatusChamado
from app.models.usuario import Usuario

__all__ = ["Chamado", "HistoricoStatus", "Perfil", "Prioridade", "StatusChamado", "Usuario"]
