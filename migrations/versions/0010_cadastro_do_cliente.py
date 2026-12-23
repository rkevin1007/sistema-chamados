"""telefone, endereço e plano no cadastro

Revision ID: 0010
Revises: 0009
Create Date: 2026-12-23 11:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0010"
down_revision: str | Sequence[str] | None = "0009"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("usuarios", sa.Column("telefone", sa.String(length=11), nullable=True))
    op.add_column("usuarios", sa.Column("endereco", sa.String(length=300), nullable=True))
    op.add_column("usuarios", sa.Column("plano", sa.String(length=60), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("usuarios", "plano")
    op.drop_column("usuarios", "endereco")
    op.drop_column("usuarios", "telefone")
