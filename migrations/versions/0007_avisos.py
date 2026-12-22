"""avisos por e-mail

Revision ID: 0007
Revises: 0006
Create Date: 2026-12-22 23:30:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0007"
down_revision: str | Sequence[str] | None = "0006"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column(
        "usuarios",
        sa.Column("avisos_email", sa.Boolean(), server_default=sa.true(), nullable=False),
    )
    op.add_column(
        "leituras_conversa",
        sa.Column("avisada_id", sa.Integer(), server_default="0", nullable=False),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("leituras_conversa", "avisada_id")
    op.drop_column("usuarios", "avisos_email")
