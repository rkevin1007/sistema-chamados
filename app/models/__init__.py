"""Importa todos os modelos: o Alembic precisa deles registrados no Base.metadata."""

from app.models.chamado import Chamado
from app.models.enums import Prioridade, StatusChamado

__all__ = ["Chamado", "Prioridade", "StatusChamado"]
