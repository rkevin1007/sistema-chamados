"""nota do atendimento

Revision ID: 0013
Revises: 0012
Create Date: 2026-12-22 15:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0013"
down_revision: str | Sequence[str] | None = "0012"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("chamados", sa.Column("nota", sa.Integer(), nullable=True))
    op.add_column("chamados", sa.Column("comentario_nota", sa.String(length=500), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("chamados", "comentario_nota")
    op.drop_column("chamados", "nota")
