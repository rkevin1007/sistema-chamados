"""Duas pessoas clicando ao mesmo tempo. Só faz sentido no MySQL: o SQLite não trava linhas."""

from concurrent.futures import ThreadPoolExecutor
from datetime import timedelta
from functools import partial
from threading import Barrier

import pytest
from sqlalchemy import func, select

from app.core.erros import ErroDeNegocio
from app.models import (
    HistoricoStatus,
    Perfil,
    Periodo,
    SituacaoVisita,
    StatusChamado,
    Usuario,
    Visita,
)
from app.models.tempo import hoje
from app.services import chamados, usuarios, visitas
from tests.conftest import URL_TESTE, SessaoTeste

pytestmark = pytest.mark.skipif(not URL_TESTE.startswith("mysql"), reason="precisa do MySQL")


def ao_mesmo_tempo(acoes) -> list[str]:
    """Cada ação roda em sua thread, com sua sessão, e todas partem juntas."""
    largada = Barrier(len(acoes))

    def rodar(acao):
        with SessaoTeste() as sessao:
            sessao.scalar(select(func.count()).select_from(Usuario))  # como o login de cada um
            largada.wait()
            try:
                acao(sessao)
                return "ok"
            except ErroDeNegocio as erro:
                return type(erro).__name__

    with ThreadPoolExecutor(len(acoes)) as threads:
        return sorted(threads.map(rodar, acoes))


def test_so_um_tecnico_consegue_assumir(cliente, novo_usuario, abrir_chamado, sessao):
    tecnicos = [novo_usuario(Perfil.tecnico)[0] for _ in range(5)]
    for _ in range(5):  # a sorte pode esconder a falha em uma rodada só
        numero = abrir_chamado(cliente[1])["id"]
        resultado = ao_mesmo_tempo(
            [partial(chamados.assumir_chamado, usuario=t, chamado_id=numero) for t in tecnicos]
        )
        assert resultado == ["Conflito"] * 4 + ["ok"]
        assumiram = select(func.count()).where(
            HistoricoStatus.chamado_id == numero,
            HistoricoStatus.status_novo == StatusChamado.em_andamento,
        )
        assert sessao.scalar(assumiram) == 1


def test_visita_nao_e_marcada_em_dobro(client, cliente, tecnico, abrir_chamado, sessao):
    numero = abrir_chamado(cliente[1])["id"]
    client.post(f"/chamados/{numero}/assumir", headers=tecnico[1])
    dia = hoje() + timedelta(days=2)
    propor = lambda s: visitas.propor(s, tecnico[0], numero, dia, Periodo.manha)  # noqa: E731

    assert ao_mesmo_tempo([propor] * 4) == ["Conflito"] * 3 + ["ok"]
    propostas = select(func.count()).where(
        Visita.chamado_id == numero, Visita.situacao == SituacaoVisita.proposta
    )
    assert sessao.scalar(propostas) == 1


def test_muitos_chutes_de_senha_juntos_nao_furam_o_limite(cliente):
    chute = lambda s: usuarios.autenticar(s, cliente[0].email, "errada123")  # noqa: E731
    resultado = ao_mesmo_tempo([chute] * 12)
    # Juntos assim, podem ser recusados até todos. O que não pode é passar de cinco.
    assert resultado.count("MuitasTentativas") >= 7
    assert "ok" not in resultado
