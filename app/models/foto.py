from sqlalchemy import ForeignKey, LargeBinary
from sqlalchemy.dialects.mysql import MEDIUMBLOB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Foto(Base):
    """A foto de uma mensagem, sempre em JPEG e já reduzida (veja app/services/fotos.py).

    Fica no banco: assim ela é gravada junto com a mensagem e entra no mesmo backup.
    """

    __tablename__ = "fotos"

    mensagem_id: Mapped[int] = mapped_column(
        ForeignKey("mensagens.id", ondelete="CASCADE"), primary_key=True
    )
    # Com o tamanho, o site reserva o espaço certo antes de a imagem chegar.
    largura: Mapped[int]
    altura: Mapped[int]
    # deferred: listar mensagens não traz os bytes. No MySQL, o BLOB comum só guarda 64 KB.
    dados: Mapped[bytes] = mapped_column(
        LargeBinary().with_variant(MEDIUMBLOB(), "mysql"), deferred=True
    )
