"""Fotos da conversa: confere, reduz e regrava antes de guardar."""

import io
import warnings

from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.erros import DadosInvalidos
from app.models import Foto

TAMANHO_MAXIMO = 12 * 1024 * 1024  # bytes do arquivo enviado
PIXELS_MAXIMO = 60_000_000  # um arquivo pequeno pode virar uma imagem gigante na memória
LADO_MAXIMO = 1600
FORMATOS = ("JPEG", "PNG", "WEBP")


def preparar(conteudo: bytes) -> Foto:
    """Abre a imagem e grava outra do zero, em JPEG.

    O nome e o tipo informados por quem envia não valem nada: só passa o que o Pillow
    consegue abrir. Regravar também descarta o que vem escondido no arquivo, como o local
    onde a foto foi tirada (GPS) ou código disfarçado de imagem.
    """
    if len(conteudo) > TAMANHO_MAXIMO:
        raise DadosInvalidos("A foto pode ter no máximo 12 MB")
    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            imagem = Image.open(io.BytesIO(conteudo), formats=FORMATOS)
            if imagem.width * imagem.height > PIXELS_MAXIMO:
                raise DadosInvalidos("A foto é grande demais. Envie uma versão menor")
            imagem = ImageOps.exif_transpose(imagem)  # a câmera grava deitada e anota o giro
            imagem.thumbnail((LADO_MAXIMO, LADO_MAXIMO))
            # Transparência vira fundo branco (o JPEG não tem transparência).
            camada = imagem.convert("RGBA")
            final = Image.new("RGB", camada.size, "white")
            final.paste(camada, mask=camada.getchannel("A"))
    except (UnidentifiedImageError, Image.DecompressionBombError, Image.DecompressionBombWarning):
        raise DadosInvalidos("Envie uma foto em JPG, PNG ou WebP") from None
    except (OSError, ValueError, SyntaxError):
        raise DadosInvalidos("Não foi possível ler esta foto. Tente outra") from None

    saida = io.BytesIO()
    final.save(saida, "JPEG", quality=82, optimize=True)
    return Foto(largura=final.width, altura=final.height, dados=saida.getvalue())
