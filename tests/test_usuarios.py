import pytest

from app.models import Perfil

NOVO_TECNICO = {"nome": "Bia Santos", "email": "bia@teste.com", "senha": "senha12345"}


def test_admin_cria_tecnico(client, admin):
    _, headers = admin

    resposta = client.post("/usuarios", headers=headers, json=NOVO_TECNICO)

    assert resposta.status_code == 201
    assert resposta.json()["perfil"] == "tecnico"
    assert resposta.json()["ativo"] is True


def test_admin_nao_cria_email_repetido(client, admin):
    _, headers = admin
    client.post("/usuarios", headers=headers, json=NOVO_TECNICO)

    resposta = client.post("/usuarios", headers=headers, json=NOVO_TECNICO)

    assert resposta.status_code == 409


@pytest.mark.parametrize("perfil", [Perfil.cliente, Perfil.tecnico])
def test_so_admin_gerencia_usuarios(client, novo_usuario, perfil):
    _, headers = novo_usuario(perfil)

    assert client.get("/usuarios", headers=headers).status_code == 403
    assert client.post("/usuarios", headers=headers, json=NOVO_TECNICO).status_code == 403
    assert client.patch("/usuarios/1", headers=headers, json={"ativo": False}).status_code == 403


def test_admin_lista_com_filtro_e_paginacao(client, admin, novo_usuario):
    _, headers = admin
    for _ in range(3):
        novo_usuario(Perfil.tecnico)
    novo_usuario(Perfil.cliente)

    resposta = client.get("/usuarios?perfil=tecnico&tamanho=2&pagina=2", headers=headers)

    corpo = resposta.json()
    assert resposta.status_code == 200
    assert corpo["total"] == 3
    assert corpo["paginas"] == 2
    assert len(corpo["itens"]) == 1
    assert all(u["perfil"] == "tecnico" for u in corpo["itens"])


def test_admin_desativa_e_reativa_usuario(client, admin, tecnico):
    _, headers = admin
    tecnico_usuario, tecnico_headers = tecnico

    resposta = client.patch(
        f"/usuarios/{tecnico_usuario.id}", headers=headers, json={"ativo": False}
    )
    assert resposta.status_code == 200
    assert resposta.json()["ativo"] is False
    assert client.get("/auth/me", headers=tecnico_headers).status_code == 401

    client.patch(f"/usuarios/{tecnico_usuario.id}", headers=headers, json={"ativo": True})
    assert client.get("/auth/me", headers=tecnico_headers).status_code == 200


@pytest.mark.parametrize("mudanca", [{"ativo": False}, {"perfil": "tecnico"}])
def test_admin_nao_pode_se_desativar_nem_se_rebaixar(client, admin, mudanca):
    usuario, headers = admin

    resposta = client.patch(f"/usuarios/{usuario.id}", headers=headers, json=mudanca)

    assert resposta.status_code == 409


def test_usuario_inexistente_retorna_404(client, admin):
    _, headers = admin
    assert client.get("/usuarios/9999", headers=headers).status_code == 404
