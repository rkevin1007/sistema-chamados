from datetime import datetime

from sqlalchemy import Boolean, DateTime, Enum, Integer, String, false
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.enums import Perfil
from app.models.tempo import agora_utc


class Usuario(Base):
    __tablename__ = "usuarios"

    id: Mapped[int] = mapped_column(primary_key=True)
    nome: Mapped[str] = mapped_column(String(100))
    email: Mapped[str] = mapped_column(String(255), unique=True)
    senha_hash: Mapped[str] = mapped_column(String(255))
    perfil: Mapped[Perfil] = mapped_column(Enum(Perfil, native_enum=False, length=10), index=True)
    ativo: Mapped[bool] = mapped_column(Boolean, default=True)
    # Aumenta a cada mudança de senha: os tokens de uma versão anterior deixam de valer.
    versao_sessao: Mapped[int] = mapped_column(Integer, default=1, server_default="1")
    # Recebeu uma senha provisória do admin e ainda precisa criar a própria.
    trocar_senha: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
    # Contato: o próprio usuário informa. Só os números do telefone, com DDD.
    telefone: Mapped[str | None] = mapped_column(String(11))
    endereco: Mapped[str | None] = mapped_column(String(300))
    # O que o cliente contratou. Só o admin muda.
    plano: Mapped[str | None] = mapped_column(String(60))
    criado_em: Mapped[datetime] = mapped_column(DateTime, default=agora_utc)
