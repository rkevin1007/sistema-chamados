"""categoria do chamado e conversa entre cliente e tecnico

Revision ID: 0003
Revises: 0002
Create Date: 2026-12-22 17:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0003"
down_revision: str | Sequence[str] | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    # Os chamados que já existem não têm categoria: ficam como "outro" (server_default).
    # Dali em diante quem preenche é o app, então o valor padrão do banco é removido.
    categoria = sa.Enum(
        "sem_internet",
        "internet_lenta",
        "configuracao",
        "visita",
        "outro",
        name="categoria",
        native_enum=False,
        length=20,
    )
    op.add_column(
        "chamados", sa.Column("categoria", categoria, nullable=False, server_default="outro")
    )
    op.alter_column(
        "chamados",
        "categoria",
        existing_type=categoria,
        existing_nullable=False,
        server_default=None,
    )
    op.create_index(op.f("ix_chamados_categoria"), "chamados", ["categoria"], unique=False)

    op.create_table(
        "mensagens",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("chamado_id", sa.Integer(), nullable=False),
        sa.Column("autor_id", sa.Integer(), nullable=False),
        sa.Column("texto", sa.Text(), nullable=False),
        sa.Column("criado_em", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(
            ["chamado_id"],
            ["chamados.id"],
            name=op.f("fk_mensagens_chamado_id_chamados"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["autor_id"], ["usuarios.id"], name=op.f("fk_mensagens_autor_id_usuarios")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_mensagens")),
    )
    op.create_index(op.f("ix_mensagens_chamado_id"), "mensagens", ["chamado_id"], unique=False)
    op.create_index(op.f("ix_mensagens_autor_id"), "mensagens", ["autor_id"], unique=False)

    op.create_table(
        "leituras_conversa",
        sa.Column("chamado_id", sa.Integer(), nullable=False),
        sa.Column("usuario_id", sa.Integer(), nullable=False),
        sa.Column("ultima_lida_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["chamado_id"],
            ["chamados.id"],
            name=op.f("fk_leituras_conversa_chamado_id_chamados"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["usuario_id"], ["usuarios.id"], name=op.f("fk_leituras_conversa_usuario_id_usuarios")
        ),
        sa.PrimaryKeyConstraint("chamado_id", "usuario_id", name=op.f("pk_leituras_conversa")),
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("leituras_conversa")
    op.drop_table("mensagens")
    op.drop_index(op.f("ix_chamados_categoria"), table_name="chamados")
    op.drop_column("chamados", "categoria")
