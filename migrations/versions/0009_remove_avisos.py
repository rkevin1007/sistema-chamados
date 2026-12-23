"""remove os avisos por e-mail

Revision ID: 0009
Revises: 0008
Create Date: 2026-12-23 10:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0009"
down_revision: str | Sequence[str] | None = "0008"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.drop_column("leituras_conversa", "avisada_id")
    op.drop_column("usuarios", "avisos_email")


def downgrade() -> None:
    """Downgrade schema."""
    op.add_column(
        "usuarios",
        sa.Column("avisos_email", sa.Boolean(), server_default=sa.true(), nullable=False),
    )
    op.add_column(
        "leituras_conversa",
        sa.Column("avisada_id", sa.Integer(), server_default="0", nullable=False),
    )
