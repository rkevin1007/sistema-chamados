from datetime import datetime

from sqlalchemy import DateTime, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.tempo import agora_utc


class Tentativa(Base):
    """Uma tentativa de login ou um pedido de link de senha, para limitar a quantidade."""

    __tablename__ = "tentativas"

    id: Mapped[int] = mapped_column(primary_key=True)
    # Hash da ação + e-mail: a tabela não guarda o que foi digitado, que pode até ser
    # uma senha escrita no campo errado.
    chave: Mapped[str] = mapped_column(String(64), index=True)
    criado_em: Mapped[datetime] = mapped_column(DateTime, default=agora_utc, index=True)
