"""Respostas prontas: a equipe lê, só o administrador muda."""

import pytest

NOVA = {"titulo": "Reiniciar", "texto": " {cliente}, desligue o roteador por 30 segundos. "}


@pytest.fixture
def pronta(client, admin):
    resposta = client.post("/respostas", headers=admin[1], json=NOVA)
    assert resposta.status_code == 201
    return resposta.json()


def test_admin_cria_muda_e_exclui(client, admin, pronta):
    assert pronta["texto"] == "{cliente}, desligue o roteador por 30 segundos."
    url = f"/respostas/{pronta['id']}"

    mudada = client.put(
        url, headers=admin[1], json={"titulo": "Boas-vindas", "texto": "Oi! Tudo bem?"}
    )
    assert mudada.json() == {"id": pronta["id"], "titulo": "Boas-vindas", "texto": "Oi! Tudo bem?"}

    assert client.delete(url, headers=admin[1]).status_code == 204
    assert client.get("/respostas", headers=admin[1]).json() == []
    assert client.delete(url, headers=admin[1]).status_code == 404
    assert client.put(url, headers=admin[1], json=NOVA).status_code == 404


def test_equipe_ve_na_ordem_em_que_foram_criadas(client, admin, tecnico, pronta):
    client.post("/respostas", headers=admin[1], json={"titulo": "Agradecer", "texto": "Obrigado!"})
    lista = client.get("/respostas", headers=tecnico[1])
    assert [r["titulo"] for r in lista.json()] == ["Reiniciar", "Agradecer"]


def test_quem_nao_pode(client, cliente, tecnico, pronta):
    url = f"/respostas/{pronta['id']}"
    assert client.get("/respostas").status_code == 401
    assert client.get("/respostas", headers=cliente[1]).status_code == 403  # é ferramenta da equipe
    for _, headers in (cliente, tecnico):
        assert client.post("/respostas", headers=headers, json=NOVA).status_code == 403
        assert client.put(url, headers=headers, json=NOVA).status_code == 403
        assert client.delete(url, headers=headers).status_code == 403


@pytest.mark.parametrize(
    "corpo",
    [{}, {**NOVA, "titulo": "  "}, {**NOVA, "titulo": "a" * 61}, {**NOVA, "texto": "a" * 2001}],
)
def test_dados_invalidos(client, admin, corpo):
    assert client.post("/respostas", headers=admin[1], json=corpo).status_code == 422
