from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, LargeBinary, String, Text
from sqlalchemy.dialects.mysql import MEDIUMBLOB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.tempo import agora_utc
from app.models.usuario import Usuario
from app.models.visita import Visita

# No MySQL, o BLOB comum só guarda 64 KB.
_IMAGEM = LargeBinary().with_variant(MEDIUMBLOB(), "mysql")


class OrdemServico(Base):
    """O registro do que foi feito numa visita, assinado pelo cliente. Não muda depois de criada."""

    __tablename__ = "ordens_servico"

    id: Mapped[int] = mapped_column(primary_key=True)
    chamado_id: Mapped[int] = mapped_column(
        ForeignKey("chamados.id", ondelete="CASCADE"), index=True
    )
    # Única: cada visita gera no máximo uma ordem, mesmo que o botão seja clicado duas vezes.
    visita_id: Mapped[int] = mapped_column(
        ForeignKey("visitas.id", ondelete="CASCADE"), unique=True
    )
    tecnico_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), index=True)
    servico: Mapped[str] = mapped_column(Text)
    material: Mapped[str] = mapped_column(Text)
    # Se ficou pendente, o chamado continua em atendimento.
    resolvido: Mapped[bool]
    # Pode ser outra pessoa da casa, e não o dono da conta.
    assinado_por: Mapped[str] = mapped_column(String(100))
    assinatura: Mapped[bytes] = mapped_column(_IMAGEM, deferred=True)
    criado_em: Mapped[datetime] = mapped_column(DateTime, default=agora_utc)

    visita: Mapped[Visita] = relationship()
    tecnico: Mapped[Usuario] = relationship()
    fotos: Mapped[list["FotoOrdem"]] = relationship(
        order_by="FotoOrdem.id", cascade="all, delete-orphan"
    )


class FotoOrdem(Base):
    """Foto do serviço feito, em JPEG e já reduzida (veja app/services/fotos.py)."""

    __tablename__ = "fotos_ordem"

    id: Mapped[int] = mapped_column(primary_key=True)
    ordem_id: Mapped[int] = mapped_column(
        ForeignKey("ordens_servico.id", ondelete="CASCADE"), index=True
    )
    largura: Mapped[int]
    altura: Mapped[int]
    dados: Mapped[bytes] = mapped_column(_IMAGEM, deferred=True)
