"""Erros de regra de negócio.

Os services lançam estes erros sem saber nada de HTTP; o handler registrado
em app/main.py converte cada um na resposta certa (404, 409...).
"""


class ErroDeNegocio(Exception):
    status_code = 400

    def __init__(self, detalhe: str):
        super().__init__(detalhe)
        self.detalhe = detalhe


class NaoEncontrado(ErroDeNegocio):
    status_code = 404


class Conflito(ErroDeNegocio):
    status_code = 409
