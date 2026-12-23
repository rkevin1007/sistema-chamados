"""Erros de regra de negócio.

Os services lançam estes erros sem saber nada de HTTP; o handler registrado
em app/main.py converte cada um na resposta certa. Assim todas as rotas
respondem erros no mesmo formato: {"detail": "mensagem"}.
"""


class ErroDeNegocio(Exception):
    status_code = 400

    def __init__(self, detalhe: str, headers: dict[str, str] | None = None):
        super().__init__(detalhe)
        self.detalhe = detalhe
        self.headers = headers


class NaoAutenticado(ErroDeNegocio):
    """401: não mandou token, ou o token é inválido/expirado."""

    status_code = 401

    def __init__(self, detalhe: str):
        super().__init__(detalhe, {"WWW-Authenticate": "Bearer"})


class SemPermissao(ErroDeNegocio):
    """403: está logado, mas o perfil não pode fazer isso."""

    status_code = 403


class NaoEncontrado(ErroDeNegocio):
    """404: o recurso não existe (ou o usuário não pode saber que ele existe)."""

    status_code = 404


class DadosInvalidos(ErroDeNegocio):
    """422: o formato está certo, mas o valor não serve (senha atual errada, link vencido...)."""

    status_code = 422


class MuitasTentativas(ErroDeNegocio):
    """429: passou do limite. O cabeçalho Retry-After diz quantos segundos esperar."""

    status_code = 429

    def __init__(self, detalhe: str, segundos: int):
        super().__init__(detalhe, {"Retry-After": str(segundos)})


class Conflito(ErroDeNegocio):
    """409: pedido válido, mas conflita com o estado atual (email repetido, transição...)."""

    status_code = 409
