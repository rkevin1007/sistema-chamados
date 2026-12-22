"""Regras de atendimento: assumir chamado e transições de status."""

import pytest

from app.models import Perfil


def mudar_status(client, headers, chamado_id, status):
    return client.patch(f"/chamados/{chamado_id}/status", headers=headers, json={"status": status})


def test_tecnico_assume_e_atendimento_comeca(client, cliente, tecnico, abrir_chamado):
    _, cliente_headers = cliente
    tecnico_usuario, headers = tecnico
    chamado = abrir_chamado(cliente_headers)

    resposta = client.post(f"/chamados/{chamado['id']}/assumir", headers=headers)

    assert resposta.status_code == 200
    corpo = resposta.json()
    assert corpo["status"] == "em_andamento"
    assert corpo["tecnico"]["id"] == tecnico_usuario.id
    assert corpo["historico"][-1]["usuario"]["id"] == tecnico_usuario.id


def test_tecnico_nao_assume_chamado_de_outro_tecnico(client, cliente, novo_usuario, abrir_chamado):
    _, cliente_headers = cliente
    _, carlos = novo_usuario(Perfil.tecnico, "Carlos")
    _, bia = novo_usuario(Perfil.tecnico, "Bia")
    chamado = abrir_chamado(cliente_headers)
    client.post(f"/chamados/{chamado['id']}/assumir", headers=carlos)

    resposta = client.post(f"/chamados/{chamado['id']}/assumir", headers=bia)

    assert resposta.status_code == 409
    assert "Carlos" in resposta.json()["detail"]


def test_admin_pode_redistribuir_chamado(client, cliente, tecnico, admin, abrir_chamado):
    _, cliente_headers = cliente
    _, tecnico_headers = tecnico
    admin_usuario, admin_headers = admin
    chamado = abrir_chamado(cliente_headers)
    client.post(f"/chamados/{chamado['id']}/assumir", headers=tecnico_headers)

    resposta = client.post(f"/chamados/{chamado['id']}/assumir", headers=admin_headers)

    assert resposta.status_code == 200
    assert resposta.json()["tecnico"]["id"] == admin_usuario.id


def test_cliente_nao_assume_nem_muda_status(client, cliente, abrir_chamado):
    _, headers = cliente
    chamado = abrir_chamado(headers)

    assert client.post(f"/chamados/{chamado['id']}/assumir", headers=headers).status_code == 403
    assert mudar_status(client, headers, chamado["id"], "em_andamento").status_code == 403


def test_fluxo_completo_registra_historico(client, cliente, tecnico, abrir_chamado):
    _, cliente_headers = cliente
    _, headers = tecnico
    chamado = abrir_chamado(cliente_headers)

    iniciado = mudar_status(client, headers, chamado["id"], "em_andamento")
    resolvido = mudar_status(client, headers, chamado["id"], "resolvido")

    assert iniciado.status_code == 200
    assert iniciado.json()["tecnico"] is not None  # quem inicia vira o responsável
    assert resolvido.status_code == 200
    assert [(h["status_anterior"], h["status_novo"]) for h in resolvido.json()["historico"]] == [
        (None, "aberto"),
        ("aberto", "em_andamento"),
        ("em_andamento", "resolvido"),
    ]


@pytest.mark.parametrize(
    ("caminho", "novo"),
    [
        ([], "resolvido"),  # aberto -> resolvido pula o atendimento
        ([], "aberto"),  # mesmo status
        (["em_andamento"], "aberto"),  # em andamento não volta para a fila
        (["em_andamento", "resolvido"], "em_andamento"),  # resolvido só volta reabrindo
    ],
)
def test_transicoes_invalidas_retornam_409(client, cliente, admin, abrir_chamado, caminho, novo):
    _, cliente_headers = cliente
    _, headers = admin
    chamado = abrir_chamado(cliente_headers)
    for status in caminho:
        assert mudar_status(client, headers, chamado["id"], status).status_code == 200

    assert mudar_status(client, headers, chamado["id"], novo).status_code == 409


def test_so_admin_reabre(client, cliente, tecnico, admin, abrir_chamado):
    _, cliente_headers = cliente
    _, tecnico_headers = tecnico
    _, admin_headers = admin
    chamado = abrir_chamado(cliente_headers)
    mudar_status(client, tecnico_headers, chamado["id"], "em_andamento")
    mudar_status(client, tecnico_headers, chamado["id"], "resolvido")

    pelo_tecnico = mudar_status(client, tecnico_headers, chamado["id"], "aberto")
    pelo_admin = mudar_status(client, admin_headers, chamado["id"], "aberto")

    assert pelo_tecnico.status_code == 403
    assert pelo_admin.status_code == 200
    assert pelo_admin.json()["status"] == "aberto"


def test_tecnico_nao_mexe_em_chamado_de_outro_tecnico(client, cliente, novo_usuario, abrir_chamado):
    _, cliente_headers = cliente
    _, carlos = novo_usuario(Perfil.tecnico)
    _, bia = novo_usuario(Perfil.tecnico)
    chamado = abrir_chamado(cliente_headers)
    client.post(f"/chamados/{chamado['id']}/assumir", headers=carlos)

    assert mudar_status(client, bia, chamado["id"], "resolvido").status_code == 403


def test_chamado_resolvido_nao_pode_ser_assumido(client, cliente, tecnico, abrir_chamado):
    _, cliente_headers = cliente
    _, headers = tecnico
    chamado = abrir_chamado(cliente_headers)
    mudar_status(client, headers, chamado["id"], "em_andamento")
    mudar_status(client, headers, chamado["id"], "resolvido")

    assert client.post(f"/chamados/{chamado['id']}/assumir", headers=headers).status_code == 409


def test_cliente_acompanha_o_status_do_proprio_chamado(client, cliente, tecnico, abrir_chamado):
    _, cliente_headers = cliente
    _, headers = tecnico
    chamado = abrir_chamado(cliente_headers)
    mudar_status(client, headers, chamado["id"], "em_andamento")

    visto_pelo_cliente = client.get(f"/chamados/{chamado['id']}", headers=cliente_headers).json()

    assert visto_pelo_cliente["status"] == "em_andamento"
    assert visto_pelo_cliente["tecnico"]["nome"] == "Carlos Lima"
