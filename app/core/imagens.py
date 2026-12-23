"""Resposta com uma imagem guardada no banco."""

from fastapi import Response


def resposta_imagem(dados: bytes, tipo: str = "image/jpeg") -> Response:
    return Response(
        dados,
        media_type=tipo,
        # private: só o navegador da pessoa guarda. Uma imagem gravada nunca muda.
        headers={
            "Cache-Control": "private, max-age=86400, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    )
