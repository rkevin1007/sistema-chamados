from datetime import date, datetime

from sqlalchemy import Date, DateTime, Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.enums import Periodo, SituacaoVisita
from app.models.tempo import agora_utc


class Visita(Base):
    """Uma visita combinada num chamado. Remarcar cria outra linha: a antiga fica no histórico."""

    __tablename__ = "visitas"

    id: Mapped[int] = mapped_column(primary_key=True)
    chamado_id: Mapped[int] = mapped_column(
        ForeignKey("chamados.id", ondelete="CASCADE"), index=True
    )
    # É um dia do calendário, não um instante: por isso Date, sem hora nem fuso.
    data: Mapped[date] = mapped_column(Date, index=True)
    periodo: Mapped[Periodo] = mapped_column(Enum(Periodo, native_enum=False, length=10))
    situacao: Mapped[SituacaoVisita] = mapped_column(
        Enum(SituacaoVisita, native_enum=False, length=20), default=SituacaoVisita.proposta
    )
    # Só existe depois que o cliente confirma.
    endereco: Mapped[str | None] = mapped_column(String(300))
    criado_em: Mapped[datetime] = mapped_column(DateTime, default=agora_utc)
    atualizado_em: Mapped[datetime] = mapped_column(DateTime, default=agora_utc, onupdate=agora_utc)

    @property
    def ativa(self) -> bool:
        return self.situacao in (SituacaoVisita.proposta, SituacaoVisita.confirmada)
