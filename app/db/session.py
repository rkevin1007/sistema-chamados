"""Conexão com o banco e a sessão usada em cada requisição."""

from collections.abc import Iterator

from sqlalchemy import Engine, create_engine
from sqlalchemy.engine import URL, make_url
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import configuracoes


def criar_engine(url: URL | str) -> Engine:
    opcoes = {}
    if make_url(url).get_backend_name() == "mysql":
        # O padrão do MySQL (REPEATABLE READ) mostra os dados como estavam na primeira
        # consulta da requisição. Quem esperou outra pessoa terminar (travar_chamado)
        # precisa ver o que ela gravou, e é isso que o READ COMMITTED faz.
        opcoes["isolation_level"] = "READ COMMITTED"
    # pool_pre_ping testa a conexão antes de usar: evita erro quando o MySQL
    # derruba conexões paradas há muito tempo.
    return create_engine(url, pool_pre_ping=True, **opcoes)


engine = criar_engine(configuracoes.url_banco)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def obter_sessao() -> Iterator[Session]:
    """Dependência do FastAPI: abre uma sessão por requisição e sempre fecha no fim."""
    sessao = SessionLocal()
    try:
        yield sessao
    finally:
        sessao.close()
