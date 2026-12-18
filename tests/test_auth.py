from datetime import UTC, datetime, timedelta

import jwt

from app.core.config import configuracoes
from app.models import Perfil, Usuario
from tests.conftest import SENHA

DADOS_CADASTRO = {"nome": "Maria Souza", "email": "maria@teste.com", "senha": SENHA}


def test_registrar_cria_sempre_cliente_e_guarda_hash(client, sessao):
    resposta = client.post("/auth/registrar", json={**DADOS_CADASTRO, "perfil": "admin"})

    assert resposta.status_code == 201
    corpo = resposta.json()
    assert corpo["perfil"] == "cliente"  # o campo "perfil" enviado é ignorado
    assert "senha" not in corpo and "senha_hash" not in corpo

    usuario = sessao.get(Usuario, corpo["id"])
    assert usuario.senha_hash != SENHA
    assert usuario.senha_hash.startswith("$argon2")


def test_registrar_email_repetido_retorna_409(client):
    client.post("/auth/registrar", json=DADOS_CADASTRO)
    resposta = client.post("/auth/registrar", json={**DADOS_CADASTRO, "email": "MARIA@teste.com"})

    assert resposta.status_code == 409
    assert resposta.json()["detail"] == "Já existe uma conta com este email"


def test_registrar_dados_invalidos_retorna_422_com_campos(client):
    resposta = client.post("/auth/registrar", json={"nome": "M", "email": "x", "senha": "123"})

    assert resposta.status_code == 422
    corpo = resposta.json()
    assert corpo["detail"] == "Dados inválidos"
    assert {erro["campo"] for erro in corpo["erros"]} == {"nome", "email", "senha"}


def test_login_devolve_token_e_usuario(client):
    client.post("/auth/registrar", json=DADOS_CADASTRO)

    resposta = client.post("/auth/login", data={"username": "maria@teste.com", "password": SENHA})

    assert resposta.status_code == 200
    corpo = resposta.json()
    assert corpo["token_type"] == "bearer"
    assert corpo["usuario"]["email"] == "maria@teste.com"
    dados = jwt.decode(corpo["access_token"], configuracoes.jwt_segredo, algorithms=["HS256"])
    assert dados["sub"] == str(corpo["usuario"]["id"])
    assert dados["perfil"] == "cliente"


def test_login_com_senha_errada_ou_email_inexistente_tem_a_mesma_resposta(client):
    client.post("/auth/registrar", json=DADOS_CADASTRO)

    senha_errada = client.post(
        "/auth/login", data={"username": "maria@teste.com", "password": "errada123"}
    )
    email_inexistente = client.post(
        "/auth/login", data={"username": "ninguem@teste.com", "password": SENHA}
    )

    for resposta in (senha_errada, email_inexistente):
        assert resposta.status_code == 401
        assert resposta.json()["detail"] == "Email ou senha incorretos"
        assert resposta.headers["WWW-Authenticate"] == "Bearer"


def test_me_devolve_o_usuario_logado(client, cliente):
    usuario, headers = cliente

    resposta = client.get("/auth/me", headers=headers)

    assert resposta.status_code == 200
    assert resposta.json()["id"] == usuario.id


def test_rota_protegida_sem_token_retorna_401(client):
    assert client.get("/auth/me").status_code == 401


def test_token_invalido_retorna_401(client):
    resposta = client.get("/auth/me", headers={"Authorization": "Bearer token-falso"})
    assert resposta.status_code == 401


def test_token_expirado_retorna_401(client, cliente):
    usuario, _ = cliente
    vencido = jwt.encode(
        {"sub": str(usuario.id), "exp": datetime.now(UTC) - timedelta(minutes=1)},
        configuracoes.jwt_segredo,
        algorithm="HS256",
    )
    resposta = client.get("/auth/me", headers={"Authorization": f"Bearer {vencido}"})
    assert resposta.status_code == 401


def test_token_assinado_com_outro_segredo_retorna_401(client, cliente):
    usuario, _ = cliente
    falsificado = jwt.encode(
        {"sub": str(usuario.id), "perfil": "admin", "exp": datetime.now(UTC) + timedelta(hours=1)},
        "segredo-de-um-atacante-que-nao-e-o-da-api",
        algorithm="HS256",
    )
    resposta = client.get("/auth/me", headers={"Authorization": f"Bearer {falsificado}"})
    assert resposta.status_code == 401


def test_usuario_desativado_nao_entra_e_perde_o_token(client, sessao, novo_usuario):
    usuario, headers = novo_usuario(Perfil.tecnico)
    usuario.ativo = False
    sessao.commit()

    login = client.post("/auth/login", data={"username": usuario.email, "password": SENHA})
    assert login.status_code == 403
    assert client.get("/auth/me", headers=headers).status_code == 401
