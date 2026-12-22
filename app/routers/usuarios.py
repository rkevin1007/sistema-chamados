from typing import Annotated

from fastapi import APIRouter, Query, status

from app.core.deps import AdminDep, SessaoDep
from app.models import Perfil
from app.schemas.auth import SenhaProvisoria
from app.schemas.comum import Pagina
from app.schemas.usuario import UsuarioAtualizar, UsuarioCriar, UsuarioResposta
from app.services import senhas
from app.services import usuarios as servico

router = APIRouter(prefix="/usuarios", tags=["Usuários (admin)"])


@router.get("", response_model=Pagina[UsuarioResposta])
def listar_usuarios(
    sessao: SessaoDep,
    _: AdminDep,
    perfil: Perfil | None = None,
    ativo: bool | None = None,
    busca: Annotated[str | None, Query(max_length=100)] = None,
    pagina: Annotated[int, Query(ge=1)] = 1,
    tamanho: Annotated[int, Query(ge=1, le=100)] = 20,
):
    itens, total = servico.listar_usuarios(
        sessao, perfil=perfil, ativo=ativo, busca=busca, pagina=pagina, tamanho=tamanho
    )
    return Pagina.montar(itens, total, pagina, tamanho)


@router.post("", response_model=UsuarioResposta, status_code=status.HTTP_201_CREATED)
def criar_usuario(dados: UsuarioCriar, sessao: SessaoDep, _: AdminDep):
    return servico.criar_usuario(sessao, dados.nome, dados.email, dados.senha, dados.perfil)


@router.get("/{usuario_id}", response_model=UsuarioResposta)
def buscar_usuario(usuario_id: int, sessao: SessaoDep, _: AdminDep):
    return servico.buscar_usuario(sessao, usuario_id)


@router.patch("/{usuario_id}", response_model=UsuarioResposta)
def atualizar_usuario(usuario_id: int, dados: UsuarioAtualizar, sessao: SessaoDep, admin: AdminDep):
    """Muda nome, perfil ou ativa/desativa. Usuário desativado perde o acesso na hora."""
    return servico.atualizar_usuario(sessao, admin, usuario_id, dados)


@router.post("/{usuario_id}/senha", response_model=SenhaProvisoria)
def gerar_senha_provisoria(usuario_id: int, sessao: SessaoDep, admin: AdminDep):
    """Cria uma senha provisória, mostrada só nesta resposta. A pessoa troca ao entrar."""
    return SenhaProvisoria(senha=senhas.gerar_provisoria(sessao, admin, usuario_id))
