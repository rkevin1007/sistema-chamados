from fastapi import APIRouter, status

from app.core.deps import AdminDep, EquipeDep, SessaoDep
from app.schemas.resposta import RespostaPronta, RespostaSalvar
from app.services import respostas as servico

router = APIRouter(prefix="/respostas", tags=["Respostas prontas"])


@router.get("", response_model=list[RespostaPronta])
def listar_respostas(sessao: SessaoDep, _: EquipeDep):
    """Na ordem em que foram criadas, para a equipe usar durante a conversa."""
    return servico.listar(sessao)


@router.post("", response_model=RespostaPronta, status_code=status.HTTP_201_CREATED)
def criar_resposta(dados: RespostaSalvar, sessao: SessaoDep, _: AdminDep):
    return servico.criar(sessao, dados)


@router.put("/{resposta_id}", response_model=RespostaPronta)
def atualizar_resposta(resposta_id: int, dados: RespostaSalvar, sessao: SessaoDep, _: AdminDep):
    return servico.atualizar(sessao, resposta_id, dados)


@router.delete("/{resposta_id}", status_code=status.HTTP_204_NO_CONTENT)
def excluir_resposta(resposta_id: int, sessao: SessaoDep, _: AdminDep):
    """As mensagens já enviadas com este texto continuam nas conversas."""
    servico.excluir(sessao, resposta_id)
