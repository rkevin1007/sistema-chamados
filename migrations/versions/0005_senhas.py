"""troca e recuperação de senha

Revision ID: 0005
Revises: 0004
Create Date: 2026-12-22 21:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0005"
down_revision: str | Sequence[str] | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    # server_default: preenche os usuários que já existem.
    op.add_column(
        "usuarios",
        sa.Column("versao_sessao", sa.Integer(), server_default="1", nullable=False),
    )
    op.add_column(
        "usuarios",
        sa.Column("trocar_senha", sa.Boolean(), server_default=sa.false(), nullable=False),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("usuarios", "trocar_senha")
    op.drop_column("usuarios", "versao_sessao")
