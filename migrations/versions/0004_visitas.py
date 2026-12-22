"""visita agendada

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-22 19:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0004"
down_revision: str | Sequence[str] | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "visitas",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("chamado_id", sa.Integer(), nullable=False),
        sa.Column("data", sa.Date(), nullable=False),
        sa.Column(
            "periodo",
            sa.Enum("manha", "tarde", name="periodo", native_enum=False, length=10),
            nullable=False,
        ),
        sa.Column(
            "situacao",
            sa.Enum(
                "proposta",
                "confirmada",
                "recusada",
                "cancelada",
                "realizada",
                name="situacaovisita",
                native_enum=False,
                length=20,
            ),
            nullable=False,
        ),
        sa.Column("endereco", sa.String(length=300), nullable=True),
        sa.Column("criado_em", sa.DateTime(), nullable=False),
        sa.Column("atualizado_em", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ["chamado_id"],
            ["chamados.id"],
            name=op.f("fk_visitas_chamado_id_chamados"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_visitas")),
    )
    op.create_index(op.f("ix_visitas_chamado_id"), "visitas", ["chamado_id"], unique=False)
    op.create_index(op.f("ix_visitas_data"), "visitas", ["data"], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("visitas")
