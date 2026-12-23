"""respostas prontas

Revision ID: 0014
Revises: 0013
Create Date: 2026-12-22 16:00:00

"""

from collections.abc import Sequence
from datetime import UTC, datetime

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0014"
down_revision: str | Sequence[str] | None = "0013"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# Para a lista não começar vazia. O administrador pode mudar ou apagar.
INICIAIS = [
    (
        "Primeiro contato",
        "Oi, {cliente}! Aqui é {tecnico}, do suporte. Vou cuidar do seu chamado. "
        "O problema está acontecendo agora?",
    ),
    (
        "Reiniciar o roteador",
        "{cliente}, tire o roteador da tomada, espere 30 segundos e ligue de novo. "
        "As luzes voltam em uns 3 minutos. Me conte se funcionou.",
    ),
    (
        "Pedir foto das luzes",
        "Consegue me mandar uma foto da frente do roteador, com as luzes aparecendo? "
        "É só tocar no ícone de foto, ao lado do campo de mensagem.",
    ),
    (
        "Testar a velocidade pelo cabo",
        "Ligue o computador no roteador com um cabo, desconecte os outros aparelhos do Wi-Fi "
        "e faça um teste de velocidade. Depois me diga quanto deu.",
    ),
    (
        "Confirmar que resolveu",
        "Está tudo funcionando por aí, {cliente}? Se estiver, vou marcar o chamado como "
        "resolvido. Se o problema voltar, você pode reabrir por aqui.",
    ),
]


def upgrade() -> None:
    """Upgrade schema."""
    tabela = op.create_table(
        "respostas_prontas",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("titulo", sa.String(length=60), nullable=False),
        sa.Column("texto", sa.Text(), nullable=False),
        sa.Column("criado_em", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_respostas_prontas")),
    )
    agora = datetime.now(UTC).replace(tzinfo=None)
    op.bulk_insert(tabela, [{"titulo": t, "texto": x, "criado_em": agora} for t, x in INICIAIS])


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("respostas_prontas")
