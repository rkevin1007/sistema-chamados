"""Prazo de atendimento: como é calculado e como aparece nas listas e nos indicadores."""

from datetime import datetime, timedelta

import pytest

from app.models import Chamado
from app.models.tempo import agora_utc, hoje

ENDERECO = {"endereco": "Rua das Flores, 120, Centro"}


def ler(texto: str) -> datetime:
    return datetime.fromisoformat(texto)


def horas(chamado: dict) -> float:
    """Quantas horas o chamado tem, da abertura até o prazo."""
    return (ler(chamado["prazo"]) - ler(chamado["criado_em"])).total_seconds() / 3600


def voltar_no_tempo(sessao, numero, dias):
    """Como se o chamado tivesse sido aberto há alguns dias."""
    chamado = sessao.get(Chamado, numero)
    chamado.prazo -= timedelta(days=dias)
    chamado.criado_em -= timedelta(days=dias)
    for passo in chamado.historico:
        passo.criado_em -= timedelta(days=dias)
    sessao.commit()


@pytest.mark.parametrize(("prioridade", "esperado"), [("alta", 4), ("media", 24), ("baixa", 72)])
def test_prazo_depende_da_prioridade(cliente, abrir_chamado, prioridade, esperado):
    chamado = abrir_chamado(cliente[1], prioridade=prioridade)
    assert horas(chamado) == pytest.approx(esperado, abs=0.01)


def test_visita_confirmada_muda_o_prazo_e_cancelar_desfaz(client, cliente, tecnico, abrir_chamado):
    chamado = abrir_chamado(cliente[1])
    url = f"/chamados/{chamado['id']}"
    client.post(f"{url}/assumir", headers=tecnico[1])
    dia = hoje() + timedelta(days=3)

    visita = {"data": dia.isoformat(), "periodo": "tarde"}
    proposta = client.post(f"{url}/visita", headers=tecnico[1], json=visita).json()
    assert proposta["prazo"] == chamado["prazo"]  # sem a resposta do cliente, nada muda

    confirmada = client.post(f"{url}/visita/confirmar", headers=cliente[1], json=ENDERECO).json()
    # 18h em Brasília são 21h em UTC.
    assert ler(confirmada["prazo"]).replace(tzinfo=None) == datetime(
        dia.year, dia.month, dia.day, 21
    )
    cancelada = client.delete(f"{url}/visita", headers=tecnico[1]).json()
    assert cancelada["prazo"] == chamado["prazo"]


def test_visita_antes_do_prazo_nao_encurta(client, cliente, tecnico, abrir_chamado):
    chamado = abrir_chamado(cliente[1], prioridade="baixa")
    url = f"/chamados/{chamado['id']}"
    client.post(f"{url}/assumir", headers=tecnico[1])
    visita = {"data": hoje().isoformat(), "periodo": "manha"}
    client.post(f"{url}/visita", headers=tecnico[1], json=visita)
    confirmada = client.post(f"{url}/visita/confirmar", headers=cliente[1], json=ENDERECO).json()
    assert confirmada["prazo"] == chamado["prazo"]


def test_reabrir_recomeca_a_contagem(client, sessao, cliente, tecnico, admin, abrir_chamado):
    numero = abrir_chamado(cliente[1])["id"]
    client.post(f"/chamados/{numero}/assumir", headers=tecnico[1])
    url = f"/chamados/{numero}/status"
    client.patch(url, headers=tecnico[1], json={"status": "resolvido"})
    voltar_no_tempo(sessao, numero, dias=2)

    reaberto = client.patch(url, headers=admin[1], json={"status": "aberto"}).json()

    falta = ler(reaberto["prazo"]).replace(tzinfo=None) - agora_utc()
    assert falta.total_seconds() / 3600 == pytest.approx(4, abs=0.01)


def test_vencidos_na_lista_e_nos_indicadores(
    client, sessao, cliente, tecnico, admin, abrir_chamado
):
    def indicadores():
        dados = client.get("/indicadores", headers=admin[1]).json()
        return dados["vencidos"], dados["resolvidos_no_prazo"]

    assert indicadores() == (0, None)
    em_dia, vencido, tarde, na_hora = (abrir_chamado(cliente[1])["id"] for _ in range(4))
    voltar_no_tempo(sessao, vencido, dias=1)
    voltar_no_tempo(sessao, tarde, dias=1)
    for numero in (tarde, na_hora):
        client.post(f"/chamados/{numero}/assumir", headers=tecnico[1])
        resolvido = {"status": "resolvido"}
        client.patch(f"/chamados/{numero}/status", headers=tecnico[1], json=resolvido)

    assert indicadores() == (1, 50)
    lista = client.get("/chamados?vencidos=true", headers=admin[1]).json()["itens"]
    assert [c["id"] for c in lista] == [vencido]
    # Mais urgente = vence antes. O resolvido fica no fim, mesmo com o prazo mais antigo.
    ordem = client.get("/chamados?ordenar=urgencia", headers=admin[1]).json()["itens"]
    assert [c["id"] for c in ordem] == [vencido, em_dia, tarde, na_hora]
