"""Ordem de serviço: preenchida no dia da visita e assinada pelo cliente."""

import io
from datetime import timedelta

import pytest
from PIL import Image, ImageDraw

from app.models import Perfil, Visita
from app.models.tempo import hoje
from tests.test_fotos import imagem

ENDERECO = "Rua das Flores, 120, Centro"
SERVICO = "Troquei o cabo externo e testei a conexão."


def assinatura(tamanho=(600, 200), traco=((50, 100), (200, 40), (400, 150))) -> bytes:
    desenho = Image.new("RGBA", tamanho, (0, 0, 0, 0))
    ImageDraw.Draw(desenho).line(traco, fill="black", width=5)
    saida = io.BytesIO()
    desenho.save(saida, "PNG")
    return saida.getvalue()


@pytest.fixture
def base(client, cliente, tecnico, abrir_chamado):
    """Chamado com a visita confirmada para hoje."""
    url = f"/chamados/{abrir_chamado(cliente[1])['id']}"
    client.post(f"{url}/assumir", headers=tecnico[1])
    visita = {"data": hoje().isoformat(), "periodo": "manha"}
    client.post(f"{url}/visita", headers=tecnico[1], json=visita)
    client.post(f"{url}/visita/confirmar", headers=cliente[1], json={"endereco": ENDERECO})
    return url


def preencher(client, base, headers, *, desenho=None, fotos=(), **dados):
    arquivos = [("assinatura", ("a.png", desenho or assinatura(), "image/png"))]
    arquivos += [("fotos", ("f.jpg", foto, "image/jpeg")) for foto in fotos]
    dados = {"servico": SERVICO, "assinado_por": "Maria Souza", "resolvido": "true"} | dados
    return client.post(f"{base}/ordens", headers=headers, data=dados, files=arquivos)


def test_ordem_encerra_a_visita_e_o_chamado(client, cliente, tecnico, base):
    resposta = preencher(
        client, base, tecnico[1], material=" 10 m de cabo ", fotos=[imagem(), imagem("PNG")]
    )

    assert resposta.status_code == 201, resposta.text
    ordem = resposta.json()
    assert (ordem["servico"], ordem["material"]) == (SERVICO, "10 m de cabo")
    assert (ordem["tecnico"]["nome"], ordem["cliente"]["nome"]) == ("Carlos Lima", "Maria Souza")
    assert (ordem["visita"]["situacao"], ordem["visita"]["endereco"]) == ("realizada", ENDERECO)
    assert len(ordem["fotos"]) == 2

    chamado = client.get(base, headers=cliente[1]).json()
    assert chamado["status"] == "resolvido"
    assert chamado["historico"][-1]["usuario"]["nome"] == "Carlos Lima"
    assert [o["id"] for o in chamado["ordens"]] == [ordem["id"]]
    assert chamado["ultima_mensagem"]["texto"] == f"Visita feita. {SERVICO}"

    # O cliente vê a ordem, a assinatura e as fotos.
    url = f"{base}/ordens/{ordem['id']}"
    assert client.get(url, headers=cliente[1]).json() == ordem
    assinada = client.get(f"{url}/assinatura", headers=cliente[1])
    assert assinada.headers["content-type"] == "image/png"
    assert Image.open(io.BytesIO(assinada.content)).width < 600  # só a parte assinada
    foto = client.get(f"{url}/fotos/{ordem['fotos'][0]['id']}", headers=cliente[1])
    assert Image.open(io.BytesIO(foto.content)).format == "JPEG"


def test_servico_pendente_continua_em_atendimento(client, cliente, tecnico, base):
    assert preencher(client, base, tecnico[1], resolvido="false").status_code == 201

    chamado = client.get(base, headers=cliente[1]).json()
    assert (chamado["status"], chamado["visita"]["situacao"]) == ("em_andamento", "realizada")
    # A mesma visita não gera outra ordem, mas dá para combinar uma nova.
    assert preencher(client, base, tecnico[1]).status_code == 409
    nova = {"data": hoje().isoformat(), "periodo": "tarde"}
    assert client.post(f"{base}/visita", headers=tecnico[1], json=nova).status_code == 200
    client.post(f"{base}/visita/confirmar", headers=cliente[1], json={"endereco": ENDERECO})
    assert preencher(client, base, tecnico[1]).status_code == 201
    assert len(client.get(base, headers=tecnico[1]).json()["ordens"]) == 2


def test_so_o_responsavel_preenche(client, cliente, base, novo_usuario, admin):
    _, colega = novo_usuario(Perfil.tecnico)
    assert preencher(client, base, colega).status_code == 403
    assert preencher(client, base, admin[1]).status_code == 403
    assert preencher(client, base, cliente[1]).status_code == 403
    assert preencher(client, base, {}).status_code == 401


def test_outro_cliente_nao_ve_a_ordem(client, tecnico, base, novo_usuario):
    ordem = preencher(client, base, tecnico[1], fotos=[imagem()]).json()
    _, curioso = novo_usuario(Perfil.cliente)
    url = f"{base}/ordens/{ordem['id']}"
    for caminho in ("", "/assinatura", f"/fotos/{ordem['fotos'][0]['id']}"):
        assert client.get(url + caminho, headers=curioso).status_code == 404
    assert client.get(f"{base}/ordens/999", headers=tecnico[1]).status_code == 404
    assert client.get(f"{url}/fotos/999", headers=tecnico[1]).status_code == 404


def test_ordem_de_um_chamado_nao_abre_por_outro(client, cliente, tecnico, base, abrir_chamado):
    ordem = preencher(client, base, tecnico[1]).json()
    outro = abrir_chamado(cliente[1])["id"]
    url = f"/chamados/{outro}/ordens/{ordem['id']}"
    assert client.get(url, headers=tecnico[1]).status_code == 404


def test_exige_visita_confirmada_e_que_ja_chegou(client, sessao, cliente, tecnico, base):
    visita = sessao.query(Visita).one()
    visita.data = hoje() + timedelta(days=1)
    sessao.commit()
    assert preencher(client, base, tecnico[1]).status_code == 409

    client.post(f"{base}/visita/recusar", headers=cliente[1], json={"motivo": ""})
    assert preencher(client, base, tecnico[1]).status_code == 409


@pytest.mark.parametrize(
    "desenho",
    [
        assinatura(traco=()),  # em branco
        assinatura(traco=((50, 50), (52, 52))),  # só um toque
        b"nao sou uma imagem",
    ],
)
def test_assinatura_invalida(client, tecnico, base, desenho):
    assert preencher(client, base, tecnico[1], desenho=desenho).status_code == 422
    assert client.get(base, headers=tecnico[1]).json()["status"] == "em_andamento"


@pytest.mark.parametrize(
    "dados",
    [{"servico": "ok"}, {"servico": " " * 20}, {"assinado_por": ""}, {"material": "a" * 1001}],
)
def test_dados_invalidos(client, tecnico, base, dados):
    assert preencher(client, base, tecnico[1], **dados).status_code == 422


def test_limite_e_conteudo_das_fotos(client, tecnico, base):
    assert preencher(client, base, tecnico[1], fotos=[imagem()] * 5).status_code == 422
    assert preencher(client, base, tecnico[1], fotos=[b"texto"]).status_code == 422
    assert client.get(base, headers=tecnico[1]).json()["ordens"] == []
