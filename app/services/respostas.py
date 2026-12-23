"""Respostas prontas: a equipe usa, o administrador cuida da lista."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.erros import NaoEncontrado
from app.models import RespostaPronta
from app.schemas.resposta import RespostaSalvar


def listar(sessao: Session) -> list[RespostaPronta]:
    """Na ordem em que foram criadas: as primeiras viram botões na conversa."""
    return list(sessao.scalars(select(RespostaPronta).order_by(RespostaPronta.id)))


def _buscar(sessao: Session, resposta_id: int) -> RespostaPronta:
    resposta = sessao.get(RespostaPronta, resposta_id)
    if resposta is None:
        raise NaoEncontrado("Resposta pronta não encontrada")
    return resposta


def criar(sessao: Session, dados: RespostaSalvar) -> RespostaPronta:
    resposta = RespostaPronta(**dados.model_dump())
    sessao.add(resposta)
    sessao.commit()
    return resposta


def atualizar(sessao: Session, resposta_id: int, dados: RespostaSalvar) -> RespostaPronta:
    resposta = _buscar(sessao, resposta_id)
    resposta.titulo, resposta.texto = dados.titulo, dados.texto
    sessao.commit()
    return resposta


def excluir(sessao: Session, resposta_id: int) -> None:
    sessao.delete(_buscar(sessao, resposta_id))
    sessao.commit()
