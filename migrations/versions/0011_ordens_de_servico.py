"""ordens de serviço

Revision ID: 0011
Revises: 0010
Create Date: 2026-12-23 12:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import mysql

# revision identifiers, used by Alembic.
revision: str = "0011"
down_revision: str | Sequence[str] | None = "0010"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

IMAGEM = sa.LargeBinary().with_variant(mysql.MEDIUMBLOB(), "mysql")


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        "ordens_servico",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("chamado_id", sa.Integer(), nullable=False),
        sa.Column("visita_id", sa.Integer(), nullable=False),
        sa.Column("tecnico_id", sa.Integer(), nullable=False),
        sa.Column("servico", sa.Text(), nullable=False),
        sa.Column("material", sa.Text(), nullable=False),
        sa.Column("resolvido", sa.Boolean(), nullable=False),
        sa.Column("assinado_por", sa.String(length=100), nullable=False),
        sa.Column("assinatura", IMAGEM, nullable=False),
        sa.Column("criado_em", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ["chamado_id"],
            ["chamados.id"],
            name=op.f("fk_ordens_servico_chamado_id_chamados"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["tecnico_id"], ["usuarios.id"], name=op.f("fk_ordens_servico_tecnico_id_usuarios")
        ),
        sa.ForeignKeyConstraint(
            ["visita_id"],
            ["visitas.id"],
            name=op.f("fk_ordens_servico_visita_id_visitas"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_ordens_servico")),
        sa.UniqueConstraint("visita_id", name=op.f("uq_ordens_servico_visita_id")),
    )
    op.create_index(
        op.f("ix_ordens_servico_chamado_id"), "ordens_servico", ["chamado_id"], unique=False
    )
    op.create_index(
        op.f("ix_ordens_servico_tecnico_id"), "ordens_servico", ["tecnico_id"], unique=False
    )
    op.create_table(
        "fotos_ordem",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("ordem_id", sa.Integer(), nullable=False),
        sa.Column("largura", sa.Integer(), nullable=False),
        sa.Column("altura", sa.Integer(), nullable=False),
        sa.Column("dados", IMAGEM, nullable=False),
        sa.ForeignKeyConstraint(
            ["ordem_id"],
            ["ordens_servico.id"],
            name=op.f("fk_fotos_ordem_ordem_id_ordens_servico"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_fotos_ordem")),
    )
    op.create_index(op.f("ix_fotos_ordem_ordem_id"), "fotos_ordem", ["ordem_id"], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("fotos_ordem")
    op.drop_table("ordens_servico")
