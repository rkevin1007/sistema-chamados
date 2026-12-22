from datetime import timedelta

import pytest

from app.models.tempo import agora_utc, hoje
from app.services.avisos import recolher_nao_lidas


@pytest.fixture
def base(client, cliente, tecnico, abrir_chamado, caixa_de_saida):
    url = f"/chamados/{abrir_chamado(cliente[1])['id']}"
    assert client.post(f"{url}/assumir", headers=tecnico[1]).status_code == 200
    caixa_de_saida.clear()
    return url


def escrever(client, base, headers, texto="Olá"):
    resposta = client.post(f"{base}/mensagens", headers=headers, json={"texto": texto})
    return resposta.json()["id"]


def recolher(sessao, minutos=6):
    """O que o vigia enviaria daqui a alguns minutos."""
    sessao.rollback()  # como o vigia, começa sem nada lido antes (importa no MySQL)
    return recolher_nao_lidas(sessao, agora_utc() + timedelta(minutes=minutos))


def test_cliente_sabe_que_assumiram_e_que_resolveram(
    client, cliente, tecnico, abrir_chamado, caixa_de_saida
):
    chamado = abrir_chamado(cliente[1])
    url = f"/chamados/{chamado['id']}"

    client.post(f"{url}/assumir", headers=tecnico[1])
    client.patch(f"{url}/status", headers=tecnico[1], json={"status": "resolvido"})

    assert [e.para for e in caixa_de_saida] == [cliente[0].email] * 2
    assert caixa_de_saida[0].assunto.startswith("Carlos está cuidando")
    assert "resolvido" in caixa_de_saida[1].assunto
    assert caixa_de_saida[0].botao[1] == url


def test_mensagem_nao_lida_vira_um_aviso_so(client, sessao, cliente, tecnico, base):
    escrever(client, base, tecnico[1], "Quais luzes estão acesas?")
    ultima = escrever(client, base, tecnico[1], "Pode mandar uma foto?")

    assert recolher(sessao, minutos=1) == []  # talvez a pessoa ainda leia no site
    [email] = recolher(sessao)
    assert email.para == cliente[0].email
    assert "2 mensagens novas" in email.assunto
    assert "Pode mandar uma foto?" in email.texto

    # Não repete, nem com mensagem nova, até a pessoa abrir a conversa.
    ultima = escrever(client, base, tecnico[1], "Oi?")
    assert recolher(sessao) == []
    client.post(f"{base}/mensagens/lidas", headers=cliente[1], json={"ultima_id": ultima})
    assert recolher(sessao) == []
    escrever(client, base, tecnico[1], "Consegue agora?")
    assert len(recolher(sessao)) == 1


def test_mensagem_lida_nao_vira_aviso(client, sessao, cliente, tecnico, base):
    lida = escrever(client, base, cliente[1])
    client.post(f"{base}/mensagens/lidas", headers=tecnico[1], json={"ultima_id": lida})
    assert recolher(sessao) == []


def test_visita_proposta_pede_confirmacao(client, sessao, cliente, tecnico, base):
    amanha = (hoje() + timedelta(days=1)).isoformat()
    client.post(f"{base}/visita", headers=tecnico[1], json={"data": amanha, "periodo": "manha"})

    [email] = recolher(sessao)
    assert email.assunto.startswith("Confirme a visita:")

    endereco = {"endereco": "Rua das Flores, 120"}
    client.post(f"{base}/visita/confirmar", headers=cliente[1], json=endereco)
    [email] = [e for e in recolher(sessao) if e.para == tecnico[0].email]
    assert "Visita confirmada" in email.texto
    assert "Flores" not in email.texto  # o endereço fica só no sistema


def test_quem_desliga_nao_recebe(client, sessao, cliente, tecnico, base, caixa_de_saida):
    resposta = client.patch("/auth/me", headers=cliente[1], json={"avisos_email": False})
    assert resposta.json()["avisos_email"] is False
    escrever(client, base, tecnico[1])
    client.patch(f"{base}/status", headers=tecnico[1], json={"status": "resolvido"})

    assert recolher(sessao) == []
    assert caixa_de_saida == []


def test_conversa_antiga_ou_encerrada_nao_avisa(client, sessao, cliente, tecnico, base):
    escrever(client, base, tecnico[1])
    assert recolher(sessao, minutos=60 * 25) == []
    client.patch(f"{base}/status", headers=tecnico[1], json={"status": "resolvido"})
    assert recolher(sessao) == []
