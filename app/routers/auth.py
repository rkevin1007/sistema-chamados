from typing import Annotated

from fastapi import APIRouter, Depends, status
from fastapi.security import OAuth2PasswordRequestForm

from app.core.config import configuracoes
from app.core.deps import LogadoDep, SessaoDep, UsuarioDep
from app.core.seguranca import criar_token
from app.models import Perfil, Usuario
from app.schemas.auth import Token, TrocarSenha
from app.schemas.usuario import MeusDados, RegistrarCliente, UsuarioResposta
from app.services import senhas
from app.services import usuarios as servico

router = APIRouter(prefix="/auth", tags=["Autenticação"])


def _abrir_sessao(usuario: Usuario) -> Token:
    return Token(
        access_token=criar_token(usuario),
        expira_em_minutos=configuracoes.jwt_expira_minutos,
        usuario=UsuarioResposta.model_validate(usuario),
    )


@router.post("/login", response_model=Token)
def login(form: Annotated[OAuth2PasswordRequestForm, Depends()], sessao: SessaoDep):
    """Recebe email (no campo `username`) e senha como formulário, padrão OAuth2."""
    return _abrir_sessao(servico.autenticar(sessao, form.username, form.password))


@router.post("/registrar", response_model=UsuarioResposta, status_code=status.HTTP_201_CREATED)
def registrar(dados: RegistrarCliente, sessao: SessaoDep):
    """Cadastro público: sempre cria um cliente. Técnicos e admins são criados pelo admin."""
    return servico.cadastrar(sessao, dados, Perfil.cliente)


@router.get("/me", response_model=UsuarioResposta)
def eu(usuario: LogadoDep):
    return usuario


@router.patch("/me", response_model=UsuarioResposta)
def atualizar_meus_dados(dados: MeusDados, sessao: SessaoDep, usuario: UsuarioDep):
    """Muda o próprio nome, telefone ou endereço. O plano é com o admin."""
    return servico.atualizar_meus_dados(sessao, usuario, dados)


@router.post("/senha", response_model=Token)
def trocar_senha(dados: TrocarSenha, sessao: SessaoDep, usuario: LogadoDep):
    """Troca a própria senha. Sai de todos os aparelhos e devolve um token novo para este."""
    return _abrir_sessao(senhas.trocar(sessao, usuario, dados.senha_atual, dados.nova_senha))
