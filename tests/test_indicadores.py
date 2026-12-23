import pytest

from app.models import Perfil


def test_indicadores_do_admin(client, cliente, tecnico, admin, abrir_chamado):
    _, cliente_headers = cliente
    tecnico_usuario, tecnico_headers = tecnico
    _, admin_headers = admin
    resolvido = abrir_chamado(cliente_headers, "Sem internet", "alta")
    abrir_chamado(cliente_headers, "Sem internet de novo", "alta")
    abrir_chamado(cliente_headers, "Internet lenta", "media")
    client.post(f"/chamados/{resolvido['id']}/assumir", headers=tecnico_headers)
    client.patch(
        f"/chamados/{resolvido['id']}/status", headers=tecnico_headers, json={"status": "resolvido"}
    )

    resposta = client.get("/indicadores", headers=admin_headers)

    assert resposta.status_code == 200
    dados = resposta.json()
    assert dados["total"] == 3
    assert dados["por_status"] == {"aberto": 2, "em_andamento": 0, "resolvido": 1}
    assert dados["por_prioridade"] == {"baixa": 0, "media": 1, "alta": 2}
    assert dados["matriz"]["alta"] == {"aberto": 1, "em_andamento": 0, "resolvido": 1}
    assert dados["taxa_resolucao"] == 33.3
    assert dados["alta_prioridade_aguardando"] == 1
    assert dados["sem_tecnico"] == 2
    assert dados["tempo_medio_resolucao_horas"] is not None
    assert dados["tecnicos"] == [
        {
            "id": tecnico_usuario.id,
            "nome": "Carlos Lima",
            "em_andamento": 0,
            "resolvidos": 1,
            "nota_media": None,
        }
    ]


def test_indicadores_com_banco_vazio(client, admin):
    _, headers = admin
    dados = client.get("/indicadores", headers=headers).json()
    assert dados["total"] == 0
    assert dados["taxa_resolucao"] == 0
    assert dados["tempo_medio_resolucao_horas"] is None


@pytest.mark.parametrize("perfil", [Perfil.cliente, Perfil.tecnico])
def test_so_admin_ve_indicadores(client, novo_usuario, perfil):
    _, headers = novo_usuario(perfil)
    assert client.get("/indicadores", headers=headers).status_code == 403


def test_status_da_api_e_publico(client):
    assert client.get("/status").json()["status"] == "ok"
