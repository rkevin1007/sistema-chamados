"""Conexão com o banco e a sessão usada em cada requisição."""

from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import configuracoes

# pool_pre_ping testa a conexão antes de usar: evita erro quando o MySQL
# derruba conexões paradas há muito tempo.
engine = create_engine(configuracoes.url_banco, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def obter_sessao() -> Iterator[Session]:
    """Dependência do FastAPI: abre uma sessão por requisição e sempre fecha no fim."""
    sessao = SessionLocal()
    try:
        yield sessao
    finally:
        sessao.close()
