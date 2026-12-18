from typing import Annotated, Literal

from fastapi import APIRouter, Query, status

from app.core.deps import ClienteDep, EquipeDep, SessaoDep, UsuarioDep
from app.models import Prioridade, StatusChamado
from app.schemas.chamado import AtualizarStatus, ChamadoCriar, ChamadoDetalhe, ChamadoResposta
from app.schemas.comum import Pagina
from app.services import chamados as servico

router = APIRouter(prefix="/chamados", tags=["Chamados"])


@router.post("", response_model=ChamadoDetalhe, status_code=status.HTTP_201_CREATED)
def abrir_chamado(dados: ChamadoCriar, sessao: SessaoDep, cliente: ClienteDep):
    """Só clientes abrem chamados. O dono é sempre quem está logado."""
    return servico.abrir_chamado(sessao, cliente, dados)


@router.get("", response_model=Pagina[ChamadoResposta])
def listar_chamados(
    sessao: SessaoDep,
    usuario: UsuarioDep,
    status: StatusChamado | None = None,
    prioridade: Prioridade | None = None,
    busca: Annotated[
        str | None, Query(max_length=100, description="Título, descrição ou número (ex.: CH-12)")
    ] = None,
    meus: Annotated[
        bool, Query(description="Técnico: só os chamados sob sua responsabilidade")
    ] = False,
    ordenar: Literal["recentes", "antigos", "urgencia"] = "recentes",
    pagina: Annotated[int, Query(ge=1)] = 1,
    tamanho: Annotated[int, Query(ge=1, le=100)] = 20,
):
    """Cliente recebe só os próprios chamados; técnico e admin recebem todos."""
    itens, total = servico.listar_chamados(
        sessao,
        usuario,
        status=status,
        prioridade=prioridade,
        busca=busca,
        meus=meus,
        ordenar=ordenar,
        pagina=pagina,
        tamanho=tamanho,
    )
    return Pagina.montar(itens, total, pagina, tamanho)


@router.get("/{chamado_id}", response_model=ChamadoDetalhe)
def buscar_chamado(chamado_id: int, sessao: SessaoDep, usuario: UsuarioDep):
    return servico.buscar_chamado(sessao, usuario, chamado_id)


@router.post("/{chamado_id}/assumir", response_model=ChamadoDetalhe)
def assumir_chamado(chamado_id: int, sessao: SessaoDep, usuario: EquipeDep):
    """O técnico vira o responsável. Se o chamado estava aguardando, o atendimento começa."""
    return servico.assumir_chamado(sessao, usuario, chamado_id)


@router.patch("/{chamado_id}/status", response_model=ChamadoDetalhe)
def atualizar_status(
    chamado_id: int, dados: AtualizarStatus, sessao: SessaoDep, usuario: EquipeDep
):
    """Aguardando → em atendimento → resolvido. Só o admin reabre (resolvido → aguardando)."""
    return servico.atualizar_status(sessao, usuario, chamado_id, dados.status)
