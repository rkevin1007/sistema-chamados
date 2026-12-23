import io

import pytest
from PIL import Image

from app.models import Perfil
from app.services import fotos


@pytest.fixture
def base(client, cliente, tecnico, abrir_chamado):
    url = f"/chamados/{abrir_chamado(cliente[1])['id']}"
    assert client.post(f"{url}/assumir", headers=tecnico[1]).status_code == 200
    return url


def imagem(formato="JPEG", tamanho=(800, 600), modo="RGB", cor="red", **opcoes) -> bytes:
    saida = io.BytesIO()
    Image.new(modo, tamanho, cor).save(saida, formato, **opcoes)
    return saida.getvalue()


def enviar(client, base, headers, conteudo, texto=None):
    return client.post(
        f"{base}/fotos",
        headers=headers,
        files={"foto": ("roteador.jpg", conteudo, "image/jpeg")},
        data={"texto": texto} if texto is not None else {},
    )


def test_cliente_envia_foto_e_tecnico_ve(client, cliente, tecnico, base):
    resposta = enviar(client, base, cliente[1], imagem(), "  A luz está vermelha ")

    assert resposta.status_code == 201, resposta.text
    mensagem = resposta.json()
    assert mensagem["texto"] == "A luz está vermelha"
    assert mensagem["foto"] == {"largura": 800, "altura": 600}
    [recebida] = client.get(f"{base}/mensagens", headers=tecnico[1]).json()
    assert (recebida["id"], recebida["foto"]) == (mensagem["id"], mensagem["foto"])
    detalhe = client.get(base, headers=tecnico[1]).json()
    assert detalhe["nao_lidas"] == 1
    assert detalhe["ultima_mensagem"]["foto"] == mensagem["foto"]

    foto = client.get(f"{base}/mensagens/{mensagem['id']}/foto", headers=tecnico[1])
    assert foto.headers["content-type"] == "image/jpeg"
    assert foto.headers["x-content-type-options"] == "nosniff"
    assert "private" in foto.headers["cache-control"]
    assert Image.open(io.BytesIO(foto.content)).size == (800, 600)


def test_foto_sem_texto_e_mensagem_sem_foto(client, cliente, tecnico, base):
    assert enviar(client, base, cliente[1], imagem()).json()["texto"] == ""
    texto = client.post(f"{base}/mensagens", headers=tecnico[1], json={"texto": "Oi"}).json()
    assert texto["foto"] is None
    url = f"{base}/mensagens/{texto['id']}/foto"
    assert client.get(url, headers=tecnico[1]).status_code == 404


@pytest.mark.parametrize("formato", ["PNG", "WEBP"])
def test_foto_grande_e_transparente_vira_jpeg_reduzido(formato):
    foto = fotos.preparar(imagem(formato, (4000, 1000), "RGBA", (0, 0, 0, 0)))

    pronta = Image.open(io.BytesIO(foto.dados))
    assert (pronta.format, pronta.size) == ("JPEG", (1600, 400))
    assert (foto.largura, foto.altura) == (1600, 400)
    assert pronta.getpixel((10, 10)) == (255, 255, 255)


def test_foto_perde_o_gps_e_fica_em_pe():
    exif = Image.Exif()
    exif[0x0112] = 6  # tirada com o celular em pé
    exif[0x010F] = "Fabricante"
    exif.get_ifd(0x8825)[1] = "S"

    foto = fotos.preparar(imagem(tamanho=(800, 600), exif=exif))

    assert (foto.largura, foto.altura) == (600, 800)
    assert not Image.open(io.BytesIO(foto.dados)).getexif()


@pytest.mark.parametrize(
    "conteudo",
    [b"", b"<script>alert(1)</script>", imagem()[:300], imagem("GIF"), b"%PDF-1.7 qualquer"],
)
def test_arquivo_que_nao_e_foto(client, cliente, base, conteudo):
    assert enviar(client, base, cliente[1], conteudo).status_code == 422
    assert client.get(f"{base}/mensagens", headers=cliente[1]).json() == []


def test_foto_grande_demais(client, cliente, base, monkeypatch):
    monkeypatch.setattr(fotos, "PIXELS_MAXIMO", 100)
    assert enviar(client, base, cliente[1], imagem()).status_code == 422
    monkeypatch.setattr(fotos, "TAMANHO_MAXIMO", 100)
    assert enviar(client, base, cliente[1], imagem()).status_code == 422


def test_envio_enorme_e_recusado_antes_de_ser_lido(client, cliente, base):
    assert enviar(client, base, cliente[1], b"0" * (14 * 1024 * 1024)).status_code == 413


def test_quem_ve_e_quem_envia(client, novo_usuario, cliente, tecnico, abrir_chamado, base):
    _, curioso = novo_usuario(Perfil.cliente)
    _, colega = novo_usuario(Perfil.tecnico)
    foto_id = enviar(client, base, cliente[1], imagem()).json()["id"]
    url = f"{base}/mensagens/{foto_id}/foto"

    assert client.get(url, headers=colega).status_code == 200
    assert client.get(url, headers=curioso).status_code == 404
    assert client.get(url).status_code == 401
    assert enviar(client, base, curioso, imagem()).status_code == 404
    assert enviar(client, base, colega, imagem()).status_code == 403
    # A foto só abre pelo endereço do próprio chamado.
    outro = abrir_chamado(curioso)
    trocada = f"/chamados/{outro['id']}/mensagens/{foto_id}/foto"
    assert client.get(trocada, headers=curioso).status_code == 404


def test_foto_so_durante_o_atendimento(client, cliente, abrir_chamado):
    url = f"/chamados/{abrir_chamado(cliente[1])['id']}"
    assert enviar(client, url, cliente[1], imagem()).status_code == 409
