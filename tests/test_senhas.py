import pytest

from tests.conftest import SENHA

NOVA = "outrasenha123"


def entrar(client, email, senha):
    return client.post("/auth/login", data={"username": email, "password": senha})


# ---------------------------------------------------------------- Trocar a própria senha


def test_trocar_senha_derruba_os_outros_logins(client, cliente):
    usuario, headers = cliente

    resposta = client.post(
        "/auth/senha", headers=headers, json={"senha_atual": SENHA, "nova_senha": NOVA}
    )

    assert resposta.status_code == 200
    novo = {"Authorization": f"Bearer {resposta.json()['access_token']}"}
    assert client.get("/auth/me", headers=novo).status_code == 200
    assert client.get("/auth/me", headers=headers).status_code == 401
    assert entrar(client, usuario.email, SENHA).status_code == 401
    assert entrar(client, usuario.email, NOVA).status_code == 200


@pytest.mark.parametrize(
    ("atual", "nova"), [("errada12345", NOVA), (SENHA, SENHA), (SENHA, "curta")]
)
def test_trocar_senha_recusada(client, cliente, atual, nova):
    usuario, headers = cliente
    dados = {"senha_atual": atual, "nova_senha": nova}

    assert client.post("/auth/senha", headers=headers, json=dados).status_code == 422
    assert entrar(client, usuario.email, SENHA).status_code == 200


# ---------------------------------------------------------------- Senha provisória (admin)


def test_admin_gera_senha_provisoria_e_a_pessoa_cria_a_propria(client, admin, tecnico):
    usuario, antigo = tecnico

    resposta = client.post(f"/usuarios/{usuario.id}/senha", headers=admin[1])

    assert resposta.status_code == 200
    provisoria = resposta.json()["senha"]
    assert client.get("/auth/me", headers=antigo).status_code == 401
    login = entrar(client, usuario.email, provisoria).json()
    assert login["usuario"]["trocar_senha"] is True
    headers = {"Authorization": f"Bearer {login['access_token']}"}

    # Até criar a própria senha, só pode ver quem é e trocar a senha.
    assert client.get("/auth/me", headers=headers).status_code == 200
    assert client.get("/chamados", headers=headers).status_code == 403
    trocada = client.post(
        "/auth/senha", headers=headers, json={"senha_atual": provisoria, "nova_senha": NOVA}
    ).json()
    assert trocada["usuario"]["trocar_senha"] is False
    headers = {"Authorization": f"Bearer {trocada['access_token']}"}
    assert client.get("/chamados", headers=headers).status_code == 200


def test_so_admin_gera_senha_e_nunca_a_propria(client, admin, tecnico, cliente):
    alvo = cliente[0].id
    assert client.post(f"/usuarios/{alvo}/senha", headers=tecnico[1]).status_code == 403
    assert client.post(f"/usuarios/{admin[0].id}/senha", headers=admin[1]).status_code == 409
    assert client.post("/usuarios/9999/senha", headers=admin[1]).status_code == 404
