from typing import Annotated

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db.session import obter_sessao
from app.schemas.chamado import AtualizarStatus, ChamadoCriar, ChamadoResposta
from app.services import chamados as servico

router = APIRouter(prefix="/chamados", tags=["Chamados"])

SessaoDep = Annotated[Session, Depends(obter_sessao)]


@router.post("", response_model=ChamadoResposta, status_code=status.HTTP_201_CREATED)
def abrir_chamado(dados: ChamadoCriar, sessao: SessaoDep):
    return servico.abrir_chamado(sessao, dados)


@router.get("", response_model=list[ChamadoResposta])
def listar_chamados(sessao: SessaoDep):
    return servico.listar_chamados(sessao)


@router.get("/{chamado_id}", response_model=ChamadoResposta)
def buscar_chamado(chamado_id: int, sessao: SessaoDep):
    return servico.buscar_chamado(sessao, chamado_id)


@router.patch("/{chamado_id}/status", response_model=ChamadoResposta)
def atualizar_status(chamado_id: int, dados: AtualizarStatus, sessao: SessaoDep):
    return servico.atualizar_status(sessao, chamado_id, dados.status)
