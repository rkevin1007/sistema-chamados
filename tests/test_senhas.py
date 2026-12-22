import re
from datetime import UTC, datetime, timedelta

import jwt
import pytest

from app.core.config import configuracoes
from app.core.seguranca import criar_token
from app.models import Usuario
from tests.conftest import SENHA

NOVA = "outrasenha123"


def entrar(client, email, senha):
    return client.post("/auth/login", data={"username": email, "password": senha})


def pedir_link(client, caixa, email) -> str:
    """Pede o link de recuperação e tira o token do e-mail enviado."""
    assert client.post("/auth/esqueci", json={"email": email}).status_code == 202
    return re.search(r"/redefinir-senha#(\S+)", caixa[-1].botao[1]).group(1)


def redefinir(client, token, senha=NOVA):
    return client.post("/auth/redefinir", json={"token": token, "nova_senha": senha})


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


# ---------------------------------------------------------------- Esqueci minha senha


def test_recuperar_senha_por_email(client, cliente, caixa_de_saida):
    usuario, headers = cliente

    token = pedir_link(client, caixa_de_saida, f" {usuario.email.upper()} ")

    assert caixa_de_saida[0].para == usuario.email
    assert redefinir(client, token).status_code == 204
    assert entrar(client, usuario.email, NOVA).status_code == 200
    assert client.get("/auth/me", headers=headers).status_code == 401
    # O link só vale uma vez.
    assert redefinir(client, token, "terceirasenha1").status_code == 422


def test_link_antigo_deixa_de_valer_quando_a_senha_muda(client, cliente, caixa_de_saida):
    usuario, headers = cliente
    token = pedir_link(client, caixa_de_saida, usuario.email)
    client.post("/auth/senha", headers=headers, json={"senha_atual": SENHA, "nova_senha": NOVA})
    assert redefinir(client, token, "terceirasenha1").status_code == 422


def test_esqueci_nao_revela_se_a_conta_existe(client, sessao, cliente, caixa_de_saida):
    usuario, _ = cliente
    existe = client.post("/auth/esqueci", json={"email": usuario.email})
    nao_existe = client.post("/auth/esqueci", json={"email": "ninguem@teste.com"})

    assert (existe.status_code, existe.json()) == (nao_existe.status_code, nao_existe.json())
    assert len(caixa_de_saida) == 1

    sessao.get(Usuario, usuario.id).ativo = False
    sessao.commit()
    client.post("/auth/esqueci", json={"email": usuario.email})
    assert len(caixa_de_saida) == 1


def test_tokens_de_login_e_de_senha_nao_se_misturam(client, cliente, caixa_de_saida):
    usuario, _ = cliente
    do_email = pedir_link(client, caixa_de_saida, usuario.email)

    assert (
        client.get("/auth/me", headers={"Authorization": f"Bearer {do_email}"}).status_code == 401
    )
    assert redefinir(client, criar_token(usuario)).status_code == 422


def test_link_vencido_ou_adulterado(client, cliente, caixa_de_saida):
    usuario, _ = cliente
    token = pedir_link(client, caixa_de_saida, usuario.email)
    dados = jwt.decode(token, options={"verify_signature": False})
    dados["exp"] = datetime.now(UTC) - timedelta(minutes=1)
    vencido = jwt.encode(dados, configuracoes.jwt_segredo, algorithm="HS256")

    for ruim in (vencido, token[:-3] + "abc", "qualquercoisa"):
        assert redefinir(client, ruim).status_code == 422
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


# ---------------------------------------------------------------- Envio por SMTP


def test_email_sem_smtp_ou_com_falha_nao_derruba_o_pedido(client, cliente, monkeypatch):
    def cair(_mensagem):
        raise ConnectionRefusedError

    pedido = {"email": cliente[0].email}
    assert client.post("/auth/esqueci", json=pedido).status_code == 202  # SMTP não configurado
    monkeypatch.setattr(configuracoes, "smtp_host", "smtp.teste")
    monkeypatch.setattr("app.services.emails._entregar", cair)
    assert client.post("/auth/esqueci", json=pedido).status_code == 202


def test_email_protege_html_e_cabecalhos(monkeypatch):
    from app.services.emails import Email, _montar

    mensagem = _montar(
        Email("a@teste.com", "Oi\nBcc: x@teste.com", "<b>Ana</b>\n\nTchau", ("Abrir", "/x"))
    )

    assert mensagem["Subject"] == "Oi Bcc: x@teste.com"
    assert mensagem["Bcc"] is None
    html = mensagem.get_body(("html",)).get_content()
    assert "&lt;b&gt;Ana&lt;/b&gt;" in html
    assert "http://localhost:3000/x" in mensagem.get_body(("plain",)).get_content()
