from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.foto import Foto
from app.models.tempo import agora_utc
from app.models.usuario import Usuario


class Mensagem(Base):
    """Uma mensagem da conversa entre o cliente e o técnico, dentro de um chamado."""

    __tablename__ = "mensagens"

    id: Mapped[int] = mapped_column(primary_key=True)
    chamado_id: Mapped[int] = mapped_column(
        ForeignKey("chamados.id", ondelete="CASCADE"), index=True
    )
    autor_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), index=True)
    texto: Mapped[str] = mapped_column(Text)
    criado_em: Mapped[datetime] = mapped_column(DateTime, default=agora_utc)

    autor: Mapped[Usuario] = relationship()
    foto: Mapped[Foto | None] = relationship(cascade="all, delete-orphan", passive_deletes=True)


class LeituraConversa(Base):
    """Até qual mensagem cada pessoa já leu em cada chamado. O que vem depois é "não lida"."""

    __tablename__ = "leituras_conversa"

    chamado_id: Mapped[int] = mapped_column(
        ForeignKey("chamados.id", ondelete="CASCADE"), primary_key=True
    )
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), primary_key=True)
    # Só um marcador (sem chave estrangeira): serve para comparar com o id das mensagens.
    ultima_lida_id: Mapped[int]
    # Última mensagem que já virou aviso por e-mail. Só avisa de novo depois que a pessoa ler.
    avisada_id: Mapped[int] = mapped_column(default=0, server_default="0")
