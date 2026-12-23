"""Depois de resolvido: o cliente avalia o atendimento ou avisa que o problema voltou."""

from datetime import timedelta

import pytest

from app.models import Chamado, Perfil

MOTIVO = {"motivo": "Parou de novo hoje cedo."}


@pytest.fixture
def resolvido(client, cliente, tecnico, abrir_chamado):
    """O endereço de um chamado que o técnico acabou de resolver."""
    url = f"/chamados/{abrir_chamado(cliente[1])['id']}"
    client.post(f"{url}/assumir", headers=tecnico[1])
    resposta = client.patch(f"{url}/status", headers=tecnico[1], json={"status": "resolvido"})
    assert resposta.status_code == 200
    return url


def envelhecer(sessao, url, dias):
    chamado = sessao.get(Chamado, int(url.split("/")[-1]))
    for passo in chamado.historico:
        passo.criado_em -= timedelta(days=dias)
    sessao.commit()


def test_cliente_reabre_e_o_chamado_volta_para_o_mesmo_tecnico(client, cliente, tecnico, resolvido):
    client.post(f"{resolvido}/avaliacao", headers=cliente[1], json={"nota": 5})

    resposta = client.post(f"{resolvido}/reabrir", headers=cliente[1], json=MOTIVO)

    assert resposta.status_code == 200
    chamado = resposta.json()
    assert chamado["status"] == "aberto"
    assert chamado["tecnico"]["nome"] == "Carlos Lima"
    assert chamado["nota"] is None  # a nota era do atendimento anterior
    assert chamado["reabrir_ate"] is None
    assert chamado["historico"][-1]["usuario"]["nome"] == "Maria Souza"
    # O técnico recebe o motivo como mensagem nova.
    visto = client.get(resolvido, headers=tecnico[1]).json()
    assert visto["nao_lidas"] == 1
    assert visto["ultima_mensagem"]["texto"] == "O problema voltou. Parou de novo hoje cedo."


def test_reaberto_volta_para_a_fila_se_o_tecnico_saiu(client, sessao, cliente, tecnico, resolvido):
    tecnico[0].ativo = False
    sessao.commit()
    chamado = client.post(f"{resolvido}/reabrir", headers=cliente[1], json=MOTIVO).json()
    assert chamado["tecnico"] is None


def test_reabrir_tem_prazo(client, sessao, cliente, resolvido):
    envelhecer(sessao, resolvido, dias=6)
    assert client.get(resolvido, headers=cliente[1]).json()["reabrir_ate"] is not None
    envelhecer(sessao, resolvido, dias=2)
    resposta = client.post(f"{resolvido}/reabrir", headers=cliente[1], json=MOTIVO)
    assert resposta.status_code == 409
    assert "Abra um novo chamado" in resposta.json()["detail"]


def test_so_o_dono_reabre_e_avalia(client, novo_usuario, tecnico, admin, resolvido):
    _, outro = novo_usuario(Perfil.cliente)
    for caminho, corpo in (("reabrir", MOTIVO), ("avaliacao", {"nota": 1})):
        url = f"{resolvido}/{caminho}"
        assert client.post(url, json=corpo).status_code == 401
        assert client.post(url, headers=outro, json=corpo).status_code == 404
        for _, equipe in (tecnico, admin):
            assert client.post(url, headers=equipe, json=corpo).status_code == 403


def test_em_aberto_nao_da_para_reabrir_nem_avaliar(client, cliente, abrir_chamado):
    url = f"/chamados/{abrir_chamado(cliente[1])['id']}"
    assert client.post(f"{url}/reabrir", headers=cliente[1], json=MOTIVO).status_code == 409
    assert client.post(f"{url}/avaliacao", headers=cliente[1], json={"nota": 5}).status_code == 409


def test_avaliar_e_trocar_a_nota(client, cliente, tecnico, resolvido):
    antes = client.get(resolvido, headers=cliente[1]).json()["atualizado_em"]
    url = f"{resolvido}/avaliacao"
    client.post(url, headers=cliente[1], json={"nota": 2, "comentario": " Demorou. "})
    visto = client.get(resolvido, headers=tecnico[1]).json()
    assert (visto["nota"], visto["comentario_nota"]) == (2, "Demorou.")

    trocada = client.post(url, headers=cliente[1], json={"nota": 4}).json()
    assert (trocada["nota"], trocada["comentario_nota"]) == (4, None)
    assert trocada["atualizado_em"] == antes  # o dia em que foi resolvido não muda


@pytest.mark.parametrize(
    "corpo", [{}, {"nota": 0}, {"nota": 6}, {"nota": 3, "comentario": "a" * 501}]
)
def test_avaliacao_invalida(client, cliente, resolvido, corpo):
    resposta = client.post(f"{resolvido}/avaliacao", headers=cliente[1], json=corpo)
    assert resposta.status_code == 422


def test_reabrir_exige_motivo(client, cliente, resolvido):
    resposta = client.post(f"{resolvido}/reabrir", headers=cliente[1], json={"motivo": "   "})
    assert resposta.status_code == 422


def test_notas_nos_indicadores(client, cliente, tecnico, admin, novo_usuario, abrir_chamado):
    novo_usuario(Perfil.tecnico, "Zeca Sem Nota")

    def indicadores():
        dados = client.get("/indicadores", headers=admin[1]).json()
        return (
            dados["nota_media"],
            dados["avaliacoes"],
            [t["nota_media"] for t in dados["tecnicos"]],
        )

    assert indicadores() == (None, 0, [None, None])
    for nota in (5, 4, 4, None):
        url = f"/chamados/{abrir_chamado(cliente[1])['id']}"
        client.post(f"{url}/assumir", headers=tecnico[1])
        client.patch(f"{url}/status", headers=tecnico[1], json={"status": "resolvido"})
        if nota:
            client.post(f"{url}/avaliacao", headers=cliente[1], json={"nota": nota})
    assert indicadores() == (4.3, 3, [4.3, None])
