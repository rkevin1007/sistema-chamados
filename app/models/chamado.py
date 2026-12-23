from datetime import datetime

from sqlalchemy import DateTime, Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base
from app.models.enums import Categoria, Prioridade, SituacaoVisita, StatusChamado
from app.models.ordem import OrdemServico
from app.models.tempo import agora_utc
from app.models.usuario import Usuario
from app.models.visita import Visita

_Status = Enum(StatusChamado, native_enum=False, length=20)


class Chamado(Base):
    __tablename__ = "chamados"

    id: Mapped[int] = mapped_column(primary_key=True)
    titulo: Mapped[str] = mapped_column(String(150))
    descricao: Mapped[str] = mapped_column(Text)
    categoria: Mapped[Categoria] = mapped_column(
        Enum(Categoria, native_enum=False, length=20), default=Categoria.outro, index=True
    )
    prioridade: Mapped[Prioridade] = mapped_column(
        Enum(Prioridade, native_enum=False, length=10), index=True
    )
    status: Mapped[StatusChamado] = mapped_column(_Status, default=StatusChamado.aberto, index=True)
    cliente_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), index=True)
    tecnico_id: Mapped[int | None] = mapped_column(ForeignKey("usuarios.id"), index=True)
    # Até quando deve estar resolvido (veja app/services/prazos.py).
    prazo: Mapped[datetime] = mapped_column(DateTime, index=True)
    criado_em: Mapped[datetime] = mapped_column(DateTime, default=agora_utc, index=True)
    atualizado_em: Mapped[datetime] = mapped_column(DateTime, default=agora_utc, onupdate=agora_utc)

    cliente: Mapped[Usuario] = relationship(foreign_keys=[cliente_id])
    tecnico: Mapped[Usuario | None] = relationship(foreign_keys=[tecnico_id])
    historico: Mapped[list["HistoricoStatus"]] = relationship(
        back_populates="chamado",
        order_by="HistoricoStatus.id",
        cascade="all, delete-orphan",
    )

    visitas: Mapped[list[Visita]] = relationship(order_by=Visita.id, cascade="all, delete-orphan")
    ordens: Mapped[list[OrdemServico]] = relationship(
        order_by=OrdemServico.id, cascade="all, delete-orphan"
    )

    # Não é coluna: o service preenche com as mensagens que quem está logado ainda não leu.
    nao_lidas = 0
    # Também não é coluna: a mensagem mais recente da conversa (ou None).
    ultima_mensagem = None

    @property
    def visita(self) -> Visita | None:
        """A visita que vale agora. As recusadas e canceladas são só histórico."""
        ultima = self.visitas[-1] if self.visitas else None
        if ultima is None or not (ultima.ativa or ultima.situacao == SituacaoVisita.realizada):
            return None
        return ultima


class HistoricoStatus(Base):
    """Cada mudança de status de um chamado: quem mudou, de qual para qual e quando."""

    __tablename__ = "historico_status"

    id: Mapped[int] = mapped_column(primary_key=True)
    chamado_id: Mapped[int] = mapped_column(
        ForeignKey("chamados.id", ondelete="CASCADE"), index=True
    )
    usuario_id: Mapped[int] = mapped_column(ForeignKey("usuarios.id"), index=True)
    status_anterior: Mapped[StatusChamado | None] = mapped_column(_Status)
    status_novo: Mapped[StatusChamado] = mapped_column(_Status)
    criado_em: Mapped[datetime] = mapped_column(DateTime, default=agora_utc)

    chamado: Mapped[Chamado] = relationship(back_populates="historico")
    usuario: Mapped[Usuario] = relationship()
