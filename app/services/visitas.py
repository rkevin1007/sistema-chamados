"""Regras da visita agendada: o técnico propõe, o cliente confirma ou pede outra data.

Cada passo também entra na conversa como uma mensagem de quem agiu. Assim o aviso de
"mensagem nova" e a "vez de responder" funcionam para a visita sem nenhuma regra extra.
"""

from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.core.erros import Conflito, SemPermissao
from app.models import (
    Chamado,
    Mensagem,
    Periodo,
    SituacaoVisita,
    StatusChamado,
    Usuario,
    Visita,
)
from app.models.tempo import hoje
from app.services import prazos
from app.services.chamados import buscar_chamado, travar_chamado

DIAS_A_FRENTE = 60

ROTULO_PERIODO = {Periodo.manha: "de manhã", Periodo.tarde: "à tarde"}
DIAS = ("segunda", "terça", "quarta", "quinta", "sexta", "sábado", "domingo")
MESES = (
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
)


def quando(visita: Visita) -> str:
    """Ex.: "sexta, 15 de janeiro, de manhã"."""
    dia = f"{DIAS[visita.data.weekday()]}, {visita.data.day} de {MESES[visita.data.month - 1]}"
    return f"{dia}, {ROTULO_PERIODO[visita.periodo]}"


def _dizer(sessao: Session, chamado: Chamado, autor: Usuario, texto: str) -> None:
    sessao.add(Mensagem(chamado_id=chamado.id, autor_id=autor.id, texto=texto))


def _exigir_atendimento(chamado: Chamado) -> None:
    if chamado.status != StatusChamado.em_andamento:
        raise Conflito("A visita só pode ser combinada durante o atendimento")


def _exigir_responsavel(chamado: Chamado, usuario: Usuario) -> None:
    if chamado.tecnico_id != usuario.id:
        raise SemPermissao("Só o técnico responsável pode combinar a visita")


def _visita_ativa(chamado: Chamado) -> Visita:
    if chamado.visita is None or not chamado.visita.ativa:
        raise Conflito("Não há visita marcada neste chamado")
    return chamado.visita


def propor(
    sessao: Session, usuario: Usuario, chamado_id: int, data: date, periodo: Periodo
) -> Chamado:
    travar_chamado(sessao, chamado_id)
    chamado = buscar_chamado(sessao, usuario, chamado_id)
    _exigir_atendimento(chamado)
    _exigir_responsavel(chamado, usuario)
    if data < hoje():
        raise Conflito("Escolha uma data a partir de hoje")
    if data > hoje() + timedelta(days=DIAS_A_FRENTE):
        raise Conflito(f"Escolha uma data nos próximos {DIAS_A_FRENTE} dias")

    anterior = chamado.visita if chamado.visita and chamado.visita.ativa else None
    if anterior and (anterior.data, anterior.periodo) == (data, periodo):
        raise Conflito("A visita já está marcada para esse dia e período")
    if anterior:
        anterior.situacao = SituacaoVisita.cancelada

    nova = Visita(data=data, periodo=periodo, situacao=SituacaoVisita.proposta)
    chamado.visitas.append(nova)
    if anterior:
        texto = f"Precisei mudar a visita para {quando(nova)}. Você confirma?"
    else:
        # "no sábado", "no domingo", mas "na segunda".
        artigo = "no" if data.weekday() >= 5 else "na"
        texto = f"Posso fazer uma visita {artigo} {quando(nova)}. Você confirma?"
    _dizer(sessao, chamado, usuario, texto)
    prazos.recalcular(chamado)
    sessao.commit()
    return buscar_chamado(sessao, usuario, chamado_id)


def confirmar(sessao: Session, cliente: Usuario, chamado_id: int, endereco: str) -> Chamado:
    travar_chamado(sessao, chamado_id)
    chamado = buscar_chamado(sessao, cliente, chamado_id)
    _exigir_atendimento(chamado)
    visita = _visita_ativa(chamado)
    if visita.situacao == SituacaoVisita.confirmada:
        raise Conflito("Esta visita já está confirmada")
    if visita.data < hoje():
        raise Conflito("Essa data já passou. Peça outra data ao técnico")

    visita.situacao = SituacaoVisita.confirmada
    visita.endereco = endereco
    if cliente.endereco is None:
        cliente.endereco = endereco  # na próxima visita já vem preenchido
    _dizer(sessao, chamado, cliente, f"Visita confirmada: {quando(visita)}.")
    prazos.recalcular(chamado)
    sessao.commit()
    return buscar_chamado(sessao, cliente, chamado_id)


def pedir_outra_data(sessao: Session, cliente: Usuario, chamado_id: int, motivo: str) -> Chamado:
    """O cliente não pode nesse dia, mesmo que já tenha confirmado antes."""
    travar_chamado(sessao, chamado_id)
    chamado = buscar_chamado(sessao, cliente, chamado_id)
    _exigir_atendimento(chamado)
    visita = _visita_ativa(chamado)
    visita.situacao = SituacaoVisita.recusada
    _dizer(
        sessao,
        chamado,
        cliente,
        f"Não consigo receber a visita: {quando(visita)}. {motivo}".strip(),
    )
    prazos.recalcular(chamado)
    sessao.commit()
    return buscar_chamado(sessao, cliente, chamado_id)


def cancelar(sessao: Session, usuario: Usuario, chamado_id: int) -> Chamado:
    travar_chamado(sessao, chamado_id)
    chamado = buscar_chamado(sessao, usuario, chamado_id)
    _exigir_atendimento(chamado)
    _exigir_responsavel(chamado, usuario)
    visita = _visita_ativa(chamado)
    visita.situacao = SituacaoVisita.cancelada
    _dizer(sessao, chamado, usuario, f"Cancelei a visita: {quando(visita)}.")
    prazos.recalcular(chamado)
    sessao.commit()
    return buscar_chamado(sessao, usuario, chamado_id)
