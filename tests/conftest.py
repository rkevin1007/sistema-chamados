"""Configuração dos testes.

Os testes NUNCA usam o banco do .env: por padrão rodam num SQLite em memória.
Na CI, TEST_DATABASE_URL aponta para um MySQL descartável.
As variáveis abaixo precisam ser definidas antes de importar o app.
"""

import os

os.environ["DATABASE_URL"] = os.getenv("TEST_DATABASE_URL", "sqlite://")
os.environ.setdefault("JWT_SEGREDO", "segredo-usado-somente-nos-testes-automatizados")
os.environ["SMTP_HOST"] = ""  # nenhum teste envia e-mail de verdade

from collections.abc import Callable, Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.seguranca import criar_token
from app.db.base import Base
from app.db.session import obter_sessao
from app.main import app
from app.models import Perfil, Usuario
from app.services.emails import Email
from app.services.usuarios import criar_usuario

URL_TESTE = os.environ["DATABASE_URL"]
SENHA = "senha12345"

if URL_TESTE.startswith("sqlite"):
    # StaticPool: todas as conexões usam o mesmo banco em memória.
    engine = create_engine(
        URL_TESTE, connect_args={"check_same_thread": False}, poolclass=StaticPool
    )
else:
    engine = create_engine(URL_TESTE, pool_pre_ping=True)

SessaoTeste = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


@pytest.fixture(scope="session", autouse=True)
def criar_tabelas() -> Iterator[None]:
    Base.metadata.create_all(engine)
    yield
    if URL_TESTE.startswith("sqlite"):
        Base.metadata.drop_all(engine)


@pytest.fixture(autouse=True)
def limpar_tabelas() -> Iterator[None]:
    """Cada teste começa com o banco vazio."""
    yield
    with engine.begin() as conexao:
        for tabela in reversed(Base.metadata.sorted_tables):
            conexao.execute(tabela.delete())


@pytest.fixture
def sessao() -> Iterator[Session]:
    with SessaoTeste() as s:
        yield s


@pytest.fixture
def client() -> Iterator[TestClient]:
    def obter_sessao_teste() -> Iterator[Session]:
        with SessaoTeste() as s:
            yield s

    app.dependency_overrides[obter_sessao] = obter_sessao_teste
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def caixa_de_saida(monkeypatch) -> list[Email]:
    """Os e-mails que seriam enviados."""
    enviados: list[Email] = []
    monkeypatch.setattr("app.services.emails.enviar", enviados.append)
    return enviados


def cabecalho(usuario: Usuario) -> dict[str, str]:
    return {"Authorization": f"Bearer {criar_token(usuario)}"}


@pytest.fixture
def novo_usuario(sessao: Session) -> Callable[..., tuple[Usuario, dict[str, str]]]:
    """Cria um usuário direto no banco e devolve (usuario, cabeçalho de autenticação)."""
    contador = 0

    def criar(perfil: Perfil = Perfil.cliente, nome: str | None = None):
        nonlocal contador
        contador += 1
        nome = nome or f"{perfil.value.title()} {contador}"
        usuario = criar_usuario(sessao, nome, f"{perfil.value}{contador}@teste.com", SENHA, perfil)
        return usuario, cabecalho(usuario)

    return criar


@pytest.fixture
def cliente(novo_usuario):
    return novo_usuario(Perfil.cliente, "Maria Souza")


@pytest.fixture
def tecnico(novo_usuario):
    return novo_usuario(Perfil.tecnico, "Carlos Lima")


@pytest.fixture
def admin(novo_usuario):
    return novo_usuario(Perfil.admin, "Ana Ribeiro")


@pytest.fixture
def abrir_chamado(client: TestClient):
    """Abre um chamado pela API, como um cliente faria."""

    def abrir(headers: dict[str, str], titulo="Estou sem internet", prioridade="alta") -> dict:
        resposta = client.post(
            "/chamados",
            headers=headers,
            json={
                "titulo": titulo,
                "descricao": "Nada funciona desde cedo, já reiniciei tudo.",
                "prioridade": prioridade,
            },
        )
        assert resposta.status_code == 201, resposta.text
        return resposta.json()

    return abrir
