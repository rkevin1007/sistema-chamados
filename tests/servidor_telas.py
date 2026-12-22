"""API descartável para os testes de tela (frontend/e2e): banco SQLite temporário, já com o seed.

O Playwright inicia este arquivo sozinho. Nunca usa o banco do .env.
"""

import os
import sys
import tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PORTA = int(os.environ.get("PORTA_API_TELAS", "8010"))

pasta = Path(tempfile.mkdtemp(prefix="chamados-telas-"))
# Definidas antes de importar o app, que lê a configuração ao ser carregado.
os.environ["DATABASE_URL"] = f"sqlite:///{(pasta / 'telas.db').as_posix()}"
os.environ["SMTP_HOST"] = ""
os.environ["JWT_SEGREDO"] = "segredo-usado-somente-nos-testes-de-tela"
sys.path.insert(0, str(RAIZ))

import uvicorn  # noqa: E402

from app.db.base import Base  # noqa: E402
from app.db.session import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import popular  # noqa: E402
from app.services import emails  # noqa: E402

enviados: list[emails.Email] = []
emails.enviar = enviados.append


@app.get("/teste/emails")
def ver_emails(para: str):
    """Os e-mails que seriam enviados a este endereço (só existe nesta API de teste)."""
    return [e for e in enviados if e.para == para]


if __name__ == "__main__":
    Base.metadata.create_all(engine)
    with SessionLocal() as sessao:
        popular(sessao)
    uvicorn.run(app, host="127.0.0.1", port=PORTA, log_level="warning")
