"""mais respostas prontas

Revision ID: 0015
Revises: 0014
Create Date: 2026-12-22 23:00:00

"""

from collections.abc import Sequence
from datetime import UTC, datetime

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0015"
down_revision: str | Sequence[str] | None = "0014"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

NOVAS = [
    ("Estou verificando", "Estou verificando aqui, {cliente}. Já te respondo."),
    (
        "Avisar da visita",
        "Pelo que vimos, vou precisar ir até aí. Vou propor uma data, e você confirma por aqui.",
    ),
    ("Despedida", "Por nada, {cliente}! Se precisar de algo, é só chamar."),
]

respostas = sa.table(
    "respostas_prontas",
    sa.column("titulo", sa.String),
    sa.column("texto", sa.Text),
    sa.column("criado_em", sa.DateTime),
)


def upgrade() -> None:
    """Acrescenta as frases, sem repetir um título que o administrador já tenha criado."""
    existentes = set(op.get_bind().scalars(sa.select(respostas.c.titulo)))
    agora = datetime.now(UTC).replace(tzinfo=None)
    faltam = [
        {"titulo": t, "texto": x, "criado_em": agora} for t, x in NOVAS if t not in existentes
    ]
    if faltam:
        op.bulk_insert(respostas, faltam)


def downgrade() -> None:
    """Tira só as que continuam como foram criadas."""
    for titulo, texto in NOVAS:
        op.execute(
            respostas.delete().where(respostas.c.titulo == titulo, respostas.c.texto == texto)
        )
