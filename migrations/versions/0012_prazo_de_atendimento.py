"""prazo de atendimento

Revision ID: 0012
Revises: 0011
Create Date: 2026-12-22 14:00:00

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0012"
down_revision: str | Sequence[str] | None = "0011"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("chamados", sa.Column("prazo", sa.DateTime(), nullable=True))
    # Os chamados que já existem ganham o prazo que teriam: 4, 24 ou 72 horas desde a última
    # abertura, ou o fim da visita combinada (12h ou 18h de Brasília, que são 15h e 21h em UTC).
    # "atualizado_em = atualizado_em" evita que a migração conte como uma mudança no chamado.
    op.execute(
        """
        UPDATE chamados c SET atualizado_em = atualizado_em, prazo = GREATEST(
            COALESCE(
                (SELECT MAX(h.criado_em) FROM historico_status h
                 WHERE h.chamado_id = c.id AND h.status_novo = 'aberto'),
                c.criado_em
            ) + INTERVAL (CASE c.prioridade WHEN 'alta' THEN 4 WHEN 'media' THEN 24 ELSE 72 END) HOUR,
            COALESCE(
                (SELECT MAX(TIMESTAMP(v.data, IF(v.periodo = 'manha', '15:00:00', '21:00:00')))
                 FROM visitas v
                 WHERE v.chamado_id = c.id AND v.situacao IN ('confirmada', 'realizada')),
                c.criado_em
            )
        )
        """
    )
    op.alter_column("chamados", "prazo", existing_type=sa.DateTime(), nullable=False)
    op.create_index(op.f("ix_chamados_prazo"), "chamados", ["prazo"], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(op.f("ix_chamados_prazo"), table_name="chamados")
    op.drop_column("chamados", "prazo")
