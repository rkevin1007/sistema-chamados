from datetime import datetime

from sqlalchemy import DateTime, Enum, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.enums import Prioridade, StatusChamado
from app.models.tempo import agora_utc


class Chamado(Base):
    __tablename__ = "chamados"

    id: Mapped[int] = mapped_column(primary_key=True)
    titulo: Mapped[str] = mapped_column(String(150))
    descricao: Mapped[str] = mapped_column(Text)
    prioridade: Mapped[Prioridade] = mapped_column(
        Enum(Prioridade, native_enum=False, length=10), index=True
    )
    status: Mapped[StatusChamado] = mapped_column(
        Enum(StatusChamado, native_enum=False, length=20),
        default=StatusChamado.aberto,
        index=True,
    )
    criado_em: Mapped[datetime] = mapped_column(DateTime, default=agora_utc, index=True)
    atualizado_em: Mapped[datetime] = mapped_column(
        DateTime, default=agora_utc, onupdate=agora_utc
    )
