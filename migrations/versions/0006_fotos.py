"""fotos na conversa

Revision ID: 0006
Revises: 0005
Create Date: 2026-12-22 22:30:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import mysql

# revision identifiers, used by Alembic.
revision: str = "0006"
down_revision: str | Sequence[str] | None = "0005"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "fotos",
        sa.Column("mensagem_id", sa.Integer(), nullable=False),
        sa.Column("largura", sa.Integer(), nullable=False),
        sa.Column("altura", sa.Integer(), nullable=False),
        sa.Column(
            "dados",
            sa.LargeBinary().with_variant(mysql.MEDIUMBLOB(), "mysql"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["mensagem_id"],
            ["mensagens.id"],
            name=op.f("fk_fotos_mensagem_id_mensagens"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("mensagem_id", name=op.f("pk_fotos")),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("fotos")
