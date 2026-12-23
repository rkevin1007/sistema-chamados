import pytest
from sqlalchemy import select

from app import criar_admin
from app.models import Perfil, Usuario
from tests.conftest import SENHA, SessaoTeste


@pytest.fixture
def rodar(monkeypatch):
    monkeypatch.setattr(criar_admin, "SessionLocal", SessaoTeste)

    def executar(email="dona@teste.com", senha=SENHA, repetida=None) -> int:
        respostas = iter(["Dona Rosa", email])
        senhas = iter([senha, repetida or senha])
        monkeypatch.setattr("builtins.input", lambda _: next(respostas))
        monkeypatch.setattr(criar_admin, "getpass", lambda _: next(senhas))
        return criar_admin.main()

    return executar


def test_cria_o_primeiro_admin(rodar, sessao, client):
    assert rodar() == 0
    usuario = sessao.scalar(select(Usuario))
    assert (usuario.email, usuario.perfil) == ("dona@teste.com", Perfil.admin)
    login = client.post("/auth/login", data={"username": "dona@teste.com", "password": SENHA})
    assert login.status_code == 200


def test_recusa_dados_ruins_sem_mostrar_a_senha(rodar, sessao, capsys):
    assert rodar(senha="curta7x") == 1
    assert rodar(email="sem-arroba") == 1
    assert rodar(repetida="outracoisa1") == 1
    assert rodar() == 0
    assert rodar() == 1  # e-mail repetido
    assert len(sessao.scalars(select(Usuario)).all()) == 1
    saida = capsys.readouterr().out
    assert "curta7x" not in saida
    assert SENHA not in saida
