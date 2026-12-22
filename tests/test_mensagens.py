import pytest

from app.models import Perfil


@pytest.fixture
def em_atendimento(client, cliente, tecnico, abrir_chamado):
    """Chamado já assumido: a conversa está aberta. Devolve (url das mensagens, id)."""
    chamado = abrir_chamado(cliente[1])
    resposta = client.post(f"/chamados/{chamado['id']}/assumir", headers=tecnico[1])
    assert resposta.status_code == 200
    return f"/chamados/{chamado['id']}/mensagens", chamado["id"]


def enviar(client, url, headers, texto="Olá"):
    resposta = client.post(url, headers=headers, json={"texto": texto})
    assert resposta.status_code == 201, resposta.text
    return resposta.json()


def nao_lidas(client, headers, chamado_id):
    """Confere que a lista e o detalhe contam igual e devolve o número."""
    detalhe = client.get(f"/chamados/{chamado_id}", headers=headers).json()["nao_lidas"]
    itens = client.get("/chamados", headers=headers).json()["itens"]
    assert next(c for c in itens if c["id"] == chamado_id)["nao_lidas"] == detalhe
    return detalhe


def test_cliente_e_tecnico_conversam(client, cliente, tecnico, em_atendimento):
    url, _ = em_atendimento
    enviar(client, url, tecnico[1], "Quais luzes estão acesas?")
    enviar(client, url, cliente[1], "  Só a primeira.  ")

    mensagens = client.get(url, headers=cliente[1]).json()

    assert [(m["autor"]["nome"], m["texto"]) for m in mensagens] == [
        ("Carlos Lima", "Quais luzes estão acesas?"),
        ("Maria Souza", "Só a primeira."),
    ]
    assert mensagens[0]["criado_em"].endswith("Z")
    assert client.get(url, headers=tecnico[1]).json() == mensagens


def test_busca_so_as_mensagens_novas(client, cliente, tecnico, em_atendimento):
    url, _ = em_atendimento
    primeira = enviar(client, url, tecnico[1], "Primeira")
    enviar(client, url, cliente[1], "Segunda")

    novas = client.get(url, headers=tecnico[1], params={"depois_de": primeira["id"]}).json()

    assert [m["texto"] for m in novas] == ["Segunda"]


def test_mensagens_nao_vazam_para_outro_chamado(
    client, cliente, tecnico, abrir_chamado, em_atendimento
):
    url, _ = em_atendimento
    enviar(client, url, tecnico[1], "Só deste chamado")
    outro = abrir_chamado(cliente[1], "Outro problema")

    assert client.get(f"/chamados/{outro['id']}/mensagens", headers=cliente[1]).json() == []


@pytest.mark.parametrize("texto", ["", "   ", "a" * 2001])
def test_mensagem_vazia_ou_longa_demais_e_recusada(client, cliente, em_atendimento, texto):
    url, _ = em_atendimento
    assert client.post(url, headers=cliente[1], json={"texto": texto}).status_code == 422


def test_conversa_exige_login(client, em_atendimento):
    url, _ = em_atendimento
    assert client.get(url).status_code == 401
    assert client.post(url, json={"texto": "Oi"}).status_code == 401


def test_outro_cliente_nao_le_nem_escreve(client, novo_usuario, tecnico, em_atendimento):
    url, _ = em_atendimento
    enviar(client, url, tecnico[1])
    _, curioso = novo_usuario(Perfil.cliente)

    assert client.get(url, headers=curioso).status_code == 404
    assert client.post(url, headers=curioso, json={"texto": "Oi"}).status_code == 404
    assert client.post(f"{url}/lidas", headers=curioso, json={"ultima_id": 1}).status_code == 404


@pytest.mark.parametrize("perfil", [Perfil.tecnico, Perfil.admin])
def test_equipe_acompanha_mas_so_o_responsavel_escreve(
    client, novo_usuario, cliente, em_atendimento, perfil
):
    url, chamado_id = em_atendimento
    enviar(client, url, cliente[1])
    _, colega = novo_usuario(perfil)

    assert len(client.get(url, headers=colega).json()) == 1
    assert client.post(url, headers=colega, json={"texto": "Oi"}).status_code == 403
    assert nao_lidas(client, colega, chamado_id) == 0


def test_conversa_so_fica_aberta_durante_o_atendimento(
    client, cliente, tecnico, admin, abrir_chamado
):
    chamado = abrir_chamado(cliente[1])
    base = f"/chamados/{chamado['id']}"

    def tentar(headers):
        resposta = client.post(f"{base}/mensagens", headers=headers, json={"texto": "Oi"})
        return resposta.status_code

    assert tentar(cliente[1]) == 409  # aguardando
    client.post(f"{base}/assumir", headers=tecnico[1])
    assert tentar(cliente[1]) == 201
    client.patch(f"{base}/status", headers=tecnico[1], json={"status": "resolvido"})
    assert tentar(cliente[1]) == 409  # resolvido
    assert tentar(tecnico[1]) == 409
    # A conversa continua guardada para consulta.
    assert len(client.get(f"{base}/mensagens", headers=cliente[1]).json()) == 1
    client.patch(f"{base}/status", headers=admin[1], json={"status": "aberto"})
    client.patch(f"{base}/status", headers=tecnico[1], json={"status": "em_andamento"})
    assert tentar(cliente[1]) == 201  # reaberto


def test_contador_de_nao_lidas(client, cliente, tecnico, em_atendimento):
    url, chamado_id = em_atendimento
    primeira = enviar(client, url, tecnico[1], "Um")
    segunda = enviar(client, url, tecnico[1], "Dois")

    assert nao_lidas(client, cliente[1], chamado_id) == 2
    assert nao_lidas(client, tecnico[1], chamado_id) == 0  # as próprias não contam

    def ler(ultima_id):
        resposta = client.post(f"{url}/lidas", headers=cliente[1], json={"ultima_id": ultima_id})
        return resposta.json()["nao_lidas"]

    assert ler(primeira["id"]) == 1
    assert ler(segunda["id"]) == 0
    assert ler(primeira["id"]) == 0  # ler de novo uma antiga não "desmarca" as outras
    assert nao_lidas(client, cliente[1], chamado_id) == 0


def test_marcar_lida_nao_esconde_mensagens_futuras(client, cliente, tecnico, em_atendimento):
    url, chamado_id = em_atendimento
    enviar(client, url, tecnico[1])
    client.post(f"{url}/lidas", headers=cliente[1], json={"ultima_id": 999_999})

    enviar(client, url, tecnico[1], "Chegou depois")

    assert nao_lidas(client, cliente[1], chamado_id) == 1


def test_novo_responsavel_recebe_a_conversa(client, cliente, tecnico, admin, em_atendimento):
    url, chamado_id = em_atendimento
    enviar(client, url, cliente[1], "Alguém aí?")

    client.post(f"/chamados/{chamado_id}/assumir", headers=admin[1])

    assert nao_lidas(client, admin[1], chamado_id) == 1
    enviar(client, url, admin[1], "Assumi seu atendimento")
    assert client.post(url, headers=tecnico[1], json={"texto": "Oi"}).status_code == 403


def test_categoria_do_chamado(client, cliente, abrir_chamado):
    assert abrir_chamado(cliente[1])["categoria"] == "outro"  # quando não é informada

    dados = {
        "titulo": "Trocar a senha do Wi-Fi",
        "descricao": "Não sei onde muda a senha.",
        "prioridade": "baixa",
    }
    resposta = client.post(
        "/chamados", headers=cliente[1], json={**dados, "categoria": "configuracao"}
    )
    assert resposta.json()["categoria"] == "configuracao"
    invalida = client.post("/chamados", headers=cliente[1], json={**dados, "categoria": "x"})
    assert invalida.status_code == 422


def test_lista_traz_a_ultima_mensagem(client, cliente, tecnico, abrir_chamado, em_atendimento):
    url, chamado_id = em_atendimento
    sem_conversa = abrir_chamado(cliente[1], "Outro problema")["id"]
    enviar(client, url, tecnico[1], "Quais luzes estão acesas?")
    enviar(client, url, cliente[1], "a" * 300)

    itens = client.get("/chamados", headers=tecnico[1]).json()["itens"]
    ultimas = {c["id"]: c["ultima_mensagem"] for c in itens}

    assert ultimas[sem_conversa] is None
    assert ultimas[chamado_id]["autor"]["nome"] == "Maria Souza"
    assert ultimas[chamado_id]["texto"] == "a" * 200  # só a prévia
    detalhe = client.get(f"/chamados/{chamado_id}", headers=tecnico[1]).json()
    assert detalhe["ultima_mensagem"] == ultimas[chamado_id]
