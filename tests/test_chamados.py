import pytest

from app.models import Perfil


def test_cliente_abre_chamado_e_vira_o_dono(client, cliente, abrir_chamado):
    usuario, headers = cliente

    chamado = abrir_chamado(headers)

    assert chamado["status"] == "aberto"
    assert chamado["cliente"]["id"] == usuario.id
    assert chamado["tecnico"] is None
    assert chamado["criado_em"].endswith("Z")
    assert [(h["status_anterior"], h["status_novo"]) for h in chamado["historico"]] == [
        (None, "aberto")
    ]


@pytest.mark.parametrize("perfil", [Perfil.tecnico, Perfil.admin])
def test_so_cliente_abre_chamado(client, novo_usuario, perfil):
    _, headers = novo_usuario(perfil)
    resposta = client.post(
        "/chamados",
        headers=headers,
        json={"titulo": "Sem internet", "descricao": "Nada funciona aqui", "prioridade": "alta"},
    )
    assert resposta.status_code == 403


@pytest.mark.parametrize(
    "dados",
    [
        {"titulo": "abc", "descricao": "Descrição longa o bastante", "prioridade": "alta"},
        {"titulo": "Sem internet", "descricao": "curta", "prioridade": "alta"},
        {
            "titulo": "Sem internet",
            "descricao": "Descrição longa o bastante",
            "prioridade": "urgente",
        },
    ],
)
def test_abrir_chamado_valida_os_dados(client, cliente, dados):
    _, headers = cliente
    resposta = client.post("/chamados", headers=headers, json=dados)
    assert resposta.status_code == 422


def test_cliente_so_lista_os_proprios_chamados(client, novo_usuario, abrir_chamado):
    _, maria = novo_usuario(Perfil.cliente)
    _, joao = novo_usuario(Perfil.cliente)
    abrir_chamado(maria, "Chamado da Maria")
    abrir_chamado(joao, "Chamado do João")

    resposta = client.get("/chamados", headers=maria)

    assert resposta.json()["total"] == 1
    assert resposta.json()["itens"][0]["titulo"] == "Chamado da Maria"


def test_cliente_nao_ve_chamado_de_outro_cliente(client, novo_usuario, abrir_chamado):
    _, maria = novo_usuario(Perfil.cliente)
    _, joao = novo_usuario(Perfil.cliente)
    chamado = abrir_chamado(maria)

    resposta = client.get(f"/chamados/{chamado['id']}", headers=joao)

    assert resposta.status_code == 404  # 404 e não 403: não revela que o chamado existe


@pytest.mark.parametrize("perfil", [Perfil.tecnico, Perfil.admin])
def test_equipe_ve_todos_os_chamados(client, novo_usuario, abrir_chamado, perfil):
    _, maria = novo_usuario(Perfil.cliente)
    _, joao = novo_usuario(Perfil.cliente)
    abrir_chamado(maria)
    abrir_chamado(joao)
    _, headers = novo_usuario(perfil)

    assert client.get("/chamados", headers=headers).json()["total"] == 2


def test_chamado_inexistente_retorna_404(client, admin):
    _, headers = admin
    resposta = client.get("/chamados/9999", headers=headers)
    assert resposta.status_code == 404
    assert resposta.json()["detail"] == "Chamado não encontrado"


def test_filtros_por_status_e_prioridade(client, cliente, tecnico, abrir_chamado):
    _, headers = cliente
    _, tecnico_headers = tecnico
    alta = abrir_chamado(headers, "Sem internet", "alta")
    abrir_chamado(headers, "Internet lenta", "media")
    client.post(f"/chamados/{alta['id']}/assumir", headers=tecnico_headers)

    por_status = client.get("/chamados?status=em_andamento", headers=tecnico_headers).json()
    por_prioridade = client.get("/chamados?prioridade=media", headers=tecnico_headers).json()

    assert [c["id"] for c in por_status["itens"]] == [alta["id"]]
    assert [c["titulo"] for c in por_prioridade["itens"]] == ["Internet lenta"]


def test_busca_por_texto_e_por_codigo(client, cliente, admin, abrir_chamado):
    _, headers = cliente
    _, admin_headers = admin
    roteador = abrir_chamado(headers, "Roteador reiniciando")
    abrir_chamado(headers, "Internet lenta")

    por_texto = client.get("/chamados?busca=roteador", headers=admin_headers).json()
    por_codigo = client.get(f"/chamados?busca=CH-{roteador['id']}", headers=admin_headers).json()

    assert [c["id"] for c in por_texto["itens"]] == [roteador["id"]]
    assert [c["id"] for c in por_codigo["itens"]] == [roteador["id"]]


def test_paginacao(client, cliente, abrir_chamado):
    _, headers = cliente
    for i in range(5):
        abrir_chamado(headers, f"Chamado número {i}")

    pagina = client.get("/chamados?tamanho=2&pagina=3", headers=headers).json()

    assert pagina["total"] == 5
    assert pagina["paginas"] == 3
    assert len(pagina["itens"]) == 1


@pytest.mark.parametrize("parametros", ["tamanho=0", "tamanho=101", "pagina=0", "ordenar=xyz"])
def test_parametros_de_listagem_invalidos_retornam_422(client, cliente, parametros):
    _, headers = cliente
    assert client.get(f"/chamados?{parametros}", headers=headers).status_code == 422


def test_ordenar_por_urgencia(client, cliente, abrir_chamado):
    _, headers = cliente
    abrir_chamado(headers, "Dúvida na fatura", "baixa")
    abrir_chamado(headers, "Sem internet", "alta")
    abrir_chamado(headers, "Internet lenta", "media")

    itens = client.get("/chamados?ordenar=urgencia", headers=headers).json()["itens"]

    assert [c["prioridade"] for c in itens] == ["alta", "media", "baixa"]


def test_tecnico_filtra_so_os_seus(client, cliente, novo_usuario, abrir_chamado):
    _, headers = cliente
    _, carlos = novo_usuario(Perfil.tecnico)
    _, bia = novo_usuario(Perfil.tecnico)
    do_carlos = abrir_chamado(headers)
    da_bia = abrir_chamado(headers)
    client.post(f"/chamados/{do_carlos['id']}/assumir", headers=carlos)
    client.post(f"/chamados/{da_bia['id']}/assumir", headers=bia)

    meus = client.get("/chamados?meus=true", headers=carlos).json()

    assert [c["id"] for c in meus["itens"]] == [do_carlos["id"]]
