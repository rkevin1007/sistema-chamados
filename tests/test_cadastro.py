"""Telefone, endereço e plano: quem informa, quem vê e o que é aceito."""

from datetime import timedelta

import pytest

from app.models.tempo import hoje

ENDERECO = "Rua das Flores, 120, Centro"
CONTA = {"nome": "Rita Alves", "email": "rita@teste.com", "senha": "senha12345"}


def test_conta_nova_ja_com_contato(client):
    dados = CONTA | {"telefone": "(11) 98765-4321", "endereco": f"  {ENDERECO} "}
    resposta = client.post("/auth/registrar", json=dados)

    assert resposta.status_code == 201, resposta.text
    conta = resposta.json()
    assert (conta["telefone"], conta["endereco"], conta["plano"]) == ("11987654321", ENDERECO, None)


def test_contato_e_opcional_no_cadastro(client):
    dados = CONTA | {"telefone": "", "endereco": "  "}
    conta = client.post("/auth/registrar", json=dados).json()
    assert (conta["telefone"], conta["endereco"]) == (None, None)


def test_cadastro_publico_ignora_plano_e_perfil(client):
    dados = CONTA | {"plano": "Fibra 1 giga", "perfil": "admin"}
    conta = client.post("/auth/registrar", json=dados).json()
    assert (conta["plano"], conta["perfil"]) == (None, "cliente")


@pytest.mark.parametrize("telefone", ["98765-4321", "123", "abc", "(11) 98765-43210", "1" * 31])
def test_telefone_invalido(client, cliente, telefone):
    resposta = client.patch("/auth/me", headers=cliente[1], json={"telefone": telefone})
    assert resposta.status_code == 422
    assert "Value error" not in resposta.text


def test_pessoa_muda_so_os_proprios_dados(client, cliente):
    usuario, headers = cliente
    dados = {"nome": "Maria S. Souza", "telefone": "1133334444", "endereco": ENDERECO}
    client.patch("/auth/me", headers=headers, json=dados)
    # Um campo por vez, e os que só o admin muda são ignorados.
    resposta = client.patch(
        "/auth/me",
        headers=headers,
        json={"telefone": "", "plano": "Fibra 1 giga", "perfil": "admin", "email": "x@x.com"},
    )

    conta = resposta.json()
    assert resposta.status_code == 200
    assert (conta["nome"], conta["telefone"], conta["endereco"]) == (
        "Maria S. Souza",
        None,
        ENDERECO,
    )
    assert (conta["plano"], conta["perfil"], conta["email"]) == (None, "cliente", usuario.email)
    assert client.patch("/auth/me", json=dados).status_code == 401


@pytest.mark.parametrize("dados", [{"nome": None}, {"nome": "ab"}, {"endereco": "curto"}])
def test_dados_invalidos(client, cliente, dados):
    assert client.patch("/auth/me", headers=cliente[1], json=dados).status_code == 422


def test_admin_informa_o_plano(client, admin, cliente):
    url = f"/usuarios/{cliente[0].id}"
    client.patch(url, headers=admin[1], json={"plano": "Fibra 500 mega", "telefone": "1133334444"})
    conta = client.patch(url, headers=admin[1], json={"nome": "Maria Lima"}).json()
    assert (conta["nome"], conta["plano"], conta["telefone"]) == (
        "Maria Lima",
        "Fibra 500 mega",
        "1133334444",
    )
    assert client.patch(url, headers=admin[1], json={"plano": ""}).json()["plano"] is None


def test_tecnico_ve_o_contato_so_ao_abrir_o_chamado(client, cliente, tecnico, abrir_chamado):
    client.patch("/auth/me", headers=cliente[1], json={"telefone": "11987654321"})
    numero = abrir_chamado(cliente[1])["id"]

    detalhe = client.get(f"/chamados/{numero}", headers=tecnico[1]).json()
    assert detalhe["cliente"]["telefone"] == "11987654321"
    lista = client.get("/chamados", headers=tecnico[1]).json()["itens"]
    assert "telefone" not in lista[0]["cliente"]


def test_confirmar_visita_guarda_o_primeiro_endereco(client, cliente, tecnico, abrir_chamado):
    url = f"/chamados/{abrir_chamado(cliente[1])['id']}"
    client.post(f"{url}/assumir", headers=tecnico[1])

    def visitar(dias, endereco):
        data = (hoje() + timedelta(days=dias)).isoformat()
        visita = {"data": data, "periodo": "manha"}
        client.post(f"{url}/visita", headers=tecnico[1], json=visita)
        client.post(f"{url}/visita/confirmar", headers=cliente[1], json={"endereco": endereco})
        return client.get("/auth/me", headers=cliente[1]).json()["endereco"]

    assert visitar(1, ENDERECO) == ENDERECO
    # Uma visita em outro lugar não troca o endereço da conta.
    assert visitar(2, "Avenida Brasil, 900, sala 4") == ENDERECO
