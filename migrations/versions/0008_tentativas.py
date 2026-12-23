"""limite de tentativas de login

Revision ID: 0008
Revises: 0007
Create Date: 2026-12-22 23:55:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0008"
down_revision: str | Sequence[str] | None = "0007"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "tentativas",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("chave", sa.String(length=64), nullable=False),
        sa.Column("criado_em", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_tentativas")),
    )
    op.create_index(op.f("ix_tentativas_chave"), "tentativas", ["chave"])
    op.create_index(op.f("ix_tentativas_criado_em"), "tentativas", ["criado_em"])


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("tentativas")
