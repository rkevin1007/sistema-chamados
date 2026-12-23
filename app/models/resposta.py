from datetime import datetime

from sqlalchemy import DateTime, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.tempo import agora_utc


class RespostaPronta(Base):
    """Um texto que a equipe usa sempre. O técnico insere na conversa e pode mudar antes de enviar.

    {cliente} e {tecnico} viram o primeiro nome de cada um na hora de inserir.
    """

    __tablename__ = "respostas_prontas"

    id: Mapped[int] = mapped_column(primary_key=True)
    titulo: Mapped[str] = mapped_column(String(60))
    texto: Mapped[str] = mapped_column(Text)
    criado_em: Mapped[datetime] = mapped_column(DateTime, default=agora_utc)
