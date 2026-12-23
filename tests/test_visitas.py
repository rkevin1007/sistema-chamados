from datetime import timedelta

import pytest

from app.models import Perfil
from app.models.tempo import hoje

ENDERECO = "Rua das Flores, 120, casa 2"
AMANHA = hoje() + timedelta(days=1)


@pytest.fixture
def base(client, cliente, tecnico, abrir_chamado):
    """Chamado em atendimento. Devolve o endereço dele na API."""
    chamado = abrir_chamado(cliente[1])
    url = f"/chamados/{chamado['id']}"
    assert client.post(f"{url}/assumir", headers=tecnico[1]).status_code == 200
    return url


def propor(client, base, headers, data=AMANHA, periodo="manha"):
    return client.post(
        f"{base}/visita", headers=headers, json={"data": data.isoformat(), "periodo": periodo}
    )


def confirmar(client, base, headers, endereco=ENDERECO):
    return client.post(f"{base}/visita/confirmar", headers=headers, json={"endereco": endereco})


def recusar(client, base, headers, motivo=""):
    return client.post(f"{base}/visita/recusar", headers=headers, json={"motivo": motivo})


def textos(client, base, headers):
    return [m["texto"] for m in client.get(f"{base}/mensagens", headers=headers).json()]


def test_tecnico_propoe_e_cliente_confirma(client, cliente, tecnico, base):
    proposta = propor(client, base, tecnico[1])

    assert proposta.status_code == 200, proposta.text
    visita = proposta.json()["visita"]
    assert (visita["data"], visita["periodo"], visita["situacao"], visita["endereco"]) == (
        AMANHA.isoformat(),
        "manha",
        "proposta",
        None,
    )
    # A proposta chega para o cliente como mensagem não lida.
    assert client.get(base, headers=cliente[1]).json()["nao_lidas"] == 1

    confirmada = confirmar(client, base, cliente[1], f"  {ENDERECO}  ").json()
    assert confirmada["visita"]["situacao"] == "confirmada"
    assert confirmada["visita"]["endereco"] == ENDERECO
    assert confirmada["status"] == "em_andamento"  # a conversa continua aberta

    lista = client.get("/chamados", headers=tecnico[1]).json()["itens"]
    assert lista[0]["visita"] == confirmada["visita"]
    falas = textos(client, base, tecnico[1])
    assert falas[0].endswith("de manhã. Você confirma?")
    assert falas[1].startswith("Visita confirmada:")


def test_cliente_pede_outra_data_e_tecnico_propoe_de_novo(client, cliente, tecnico, base):
    propor(client, base, tecnico[1])

    recusada = recusar(client, base, cliente[1], "Só consigo à tarde.").json()

    assert recusada["visita"] is None
    assert textos(client, base, cliente[1])[-1].endswith("Só consigo à tarde.")
    assert confirmar(client, base, cliente[1]).status_code == 409  # a proposta não vale mais
    nova = propor(client, base, tecnico[1], periodo="tarde").json()["visita"]
    assert (nova["periodo"], nova["situacao"]) == ("tarde", "proposta")


def test_remarcar_exige_nova_confirmacao(client, cliente, tecnico, base):
    propor(client, base, tecnico[1])
    confirmar(client, base, cliente[1])

    assert propor(client, base, tecnico[1]).status_code == 409  # mesma data e período
    remarcada = propor(client, base, tecnico[1], AMANHA + timedelta(days=2)).json()["visita"]

    assert remarcada["situacao"] == "proposta"
    assert remarcada["endereco"] is None
    assert textos(client, base, cliente[1])[-1].startswith("Precisei mudar a visita")


def test_cliente_pode_desistir_depois_de_confirmar(client, cliente, tecnico, base):
    propor(client, base, tecnico[1])
    confirmar(client, base, cliente[1])
    assert confirmar(client, base, cliente[1]).status_code == 409
    assert recusar(client, base, cliente[1]).json()["visita"] is None


def test_tecnico_cancela(client, cliente, tecnico, base):
    assert client.delete(f"{base}/visita", headers=tecnico[1]).status_code == 409  # não há visita
    propor(client, base, tecnico[1])
    assert client.delete(f"{base}/visita", headers=tecnico[1]).json()["visita"] is None
    assert recusar(client, base, cliente[1]).status_code == 409


@pytest.mark.parametrize("dias", [-1, 61])
def test_data_fora_do_prazo(client, tecnico, base, dias):
    assert propor(client, base, tecnico[1], hoje() + timedelta(days=dias)).status_code == 409


@pytest.mark.parametrize("endereco", ["", "curto", " " * 20, "a" * 301])
def test_endereco_invalido(client, cliente, tecnico, base, endereco):
    propor(client, base, tecnico[1])
    assert confirmar(client, base, cliente[1], endereco).status_code == 422


def test_quem_pode_o_que(client, novo_usuario, cliente, tecnico, base):
    _, colega = novo_usuario(Perfil.tecnico)
    _, curioso = novo_usuario(Perfil.cliente)

    assert propor(client, base, colega).status_code == 403
    assert propor(client, base, cliente[1]).status_code == 403
    propor(client, base, tecnico[1])
    assert confirmar(client, base, tecnico[1]).status_code == 403
    assert confirmar(client, base, curioso).status_code == 404
    assert recusar(client, base, curioso).status_code == 404
    assert client.delete(f"{base}/visita", headers=colega).status_code == 403
    assert client.post(f"{base}/visita", json={}).status_code == 401


def test_visita_so_durante_o_atendimento(client, cliente, tecnico, abrir_chamado):
    url = f"/chamados/{abrir_chamado(cliente[1])['id']}"
    assert propor(client, url, tecnico[1]).status_code == 409


@pytest.mark.parametrize(("dias", "situacao"), [(0, "realizada"), (1, None)])
def test_resolver_encerra_a_visita(client, cliente, tecnico, base, dias, situacao):
    propor(client, base, tecnico[1], hoje() + timedelta(days=dias))
    confirmar(client, base, cliente[1])

    client.patch(f"{base}/status", headers=tecnico[1], json={"status": "resolvido"})

    visita = client.get(base, headers=cliente[1]).json()["visita"]
    assert (visita and visita["situacao"]) == situacao
    assert recusar(client, base, cliente[1]).status_code == 409
