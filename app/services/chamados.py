"""Regras de negócio dos chamados. Não conhecem HTTP: recebem a sessão e dados validados."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.erros import NaoEncontrado
from app.models import Chamado, StatusChamado
from app.schemas.chamado import ChamadoCriar


def abrir_chamado(sessao: Session, dados: ChamadoCriar) -> Chamado:
    chamado = Chamado(**dados.model_dump(), status=StatusChamado.aberto)
    sessao.add(chamado)
    sessao.commit()
    sessao.refresh(chamado)
    return chamado


def listar_chamados(sessao: Session) -> list[Chamado]:
    return list(sessao.scalars(select(Chamado).order_by(Chamado.id)))


def buscar_chamado(sessao: Session, chamado_id: int) -> Chamado:
    chamado = sessao.get(Chamado, chamado_id)
    if chamado is None:
        raise NaoEncontrado("Chamado não encontrado")
    return chamado


def atualizar_status(sessao: Session, chamado_id: int, status: StatusChamado) -> Chamado:
    chamado = buscar_chamado(sessao, chamado_id)
    chamado.status = status
    sessao.commit()
    sessao.refresh(chamado)
    return chamado
