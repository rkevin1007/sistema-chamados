from datetime import datetime, timedelta

import pytest
from sqlalchemy import select, update

from app.models import Tentativa, tempo
from tests.conftest import SENHA


@pytest.fixture
def entrar(client, cliente):
    def tentar(senha=SENHA, email=cliente[0].email):
        return client.post("/auth/login", data={"username": email, "password": senha})

    return tentar


def passar_o_tempo(sessao, minutos=16):
    antes = sessao.scalar(select(Tentativa.criado_em)) - timedelta(minutes=minutos)
    sessao.execute(update(Tentativa).values(criado_em=antes))
    sessao.commit()


def test_cinco_senhas_erradas_bloqueiam_ate_a_certa(entrar, sessao):
    assert [entrar("errada123").status_code for _ in range(6)] == [401] * 5 + [429]

    resposta = entrar()  # nem a senha certa: a resposta não pode confirmar um chute
    assert resposta.status_code == 429
    assert "15 minutos" in resposta.json()["detail"]
    assert 0 < int(resposta.headers["retry-after"]) <= 15 * 60

    passar_o_tempo(sessao)
    assert entrar().status_code == 200


def test_bloqueio_e_de_uma_conta_so_e_igual_para_email_sem_conta(entrar, tecnico):
    sem_conta = [entrar("errada123", "ninguem@teste.com").status_code for _ in range(6)]
    assert sem_conta == [401] * 5 + [429]
    assert entrar("errada123", " NINGUEM@teste.com ").status_code == 429
    assert entrar(email=tecnico[0].email).status_code == 200


def test_acertar_zera_a_contagem(entrar):
    for _ in range(3):
        assert [entrar("errada123").status_code for _ in range(4)] == [401] * 4
        assert entrar().status_code == 200


def test_senha_provisoria_libera_o_login(client, admin, cliente, entrar):
    for _ in range(6):
        entrar("errada123")
    resposta = client.post(f"/usuarios/{cliente[0].id}/senha", headers=admin[1])

    assert entrar(resposta.json()["senha"]).status_code == 200


def test_trocar_senha_tambem_tem_limite(client, cliente):
    """Quem pegar um computador aberto não pode ficar chutando a senha atual."""
    dados = {"senha_atual": "errada123", "nova_senha": "outrasenha1"}
    codigos = [
        client.post("/auth/senha", headers=cliente[1], json=dados).status_code for _ in range(6)
    ]
    assert codigos == [422] * 5 + [429]


def test_tabela_nao_guarda_o_email(entrar, sessao):
    entrar("errada123")
    [tentativa] = sessao.scalars(select(Tentativa)).all()
    assert len(tentativa.chave) == 64
    assert "@" not in tentativa.chave


def test_espera_nunca_passa_de_quinze_minutos(entrar, monkeypatch):
    """O MySQL guarda segundos inteiros e arredonda: 30,6 virava 31, um horário no futuro."""

    class RelogioParado(datetime):
        @classmethod
        def now(cls, tz=None):
            return datetime(2026, 12, 23, 20, 21, 30, 600_000, tzinfo=tz)

    monkeypatch.setattr(tempo, "datetime", RelogioParado)
    for _ in range(6):
        resposta = entrar("errada123")

    assert "15 minutos" in resposta.json()["detail"]
    assert int(resposta.headers["retry-after"]) == 15 * 60
