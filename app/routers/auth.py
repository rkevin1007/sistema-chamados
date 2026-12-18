from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm

from app.core.config import configuracoes
from app.core.deps import SessaoDep, UsuarioDep
from app.core.seguranca import criar_token
from app.models import Perfil
from app.schemas.auth import Token
from app.schemas.usuario import RegistrarCliente, UsuarioResposta
from app.services import usuarios as servico

router = APIRouter(prefix="/auth", tags=["Autenticação"])


@router.post("/login", response_model=Token)
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], sessao: SessaoDep):
    """Recebe email (no campo `username`) e senha como formulário, padrão OAuth2."""
    usuario = servico.autenticar(sessao, form.username, form.password)
    return Token(
        access_token=criar_token(usuario.id, usuario.perfil),
        expira_em_minutos=configuracoes.jwt_expira_minutos,
        usuario=UsuarioResposta.model_validate(usuario),
    )


@router.post("/registrar", response_model=UsuarioResposta, status_code=status.HTTP_201_CREATED)
def registrar(dados: RegistrarCliente, sessao: SessaoDep):
    """Cadastro público: sempre cria um cliente. Técnicos e admins são criados pelo admin."""
    return servico.criar_usuario(sessao, dados.nome, dados.email, dados.senha, Perfil.cliente)


@router.get("/me", response_model=UsuarioResposta)
def eu(usuario: UsuarioDep):
    return usuario
