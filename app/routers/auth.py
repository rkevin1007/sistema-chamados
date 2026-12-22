from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, status
from fastapi.security import OAuth2PasswordRequestForm

from app.core.config import configuracoes
from app.core.deps import LogadoDep, SessaoDep, UsuarioDep
from app.core.seguranca import criar_token
from app.models import Perfil, Usuario
from app.schemas.auth import Aviso, PedirLink, RedefinirSenha, Token, TrocarSenha
from app.schemas.usuario import MinhasPreferencias, RegistrarCliente, UsuarioResposta
from app.services import emails, senhas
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
    return servico.criar_usuario(sessao, dados.nome, dados.email, dados.senha, Perfil.cliente)


@router.get("/me", response_model=UsuarioResposta)
def eu(usuario: LogadoDep):
    return usuario


@router.patch("/me", response_model=UsuarioResposta)
def mudar_preferencias(dados: MinhasPreferencias, sessao: SessaoDep, usuario: UsuarioDep):
    """Liga ou desliga os avisos por e-mail."""
    usuario.avisos_email = dados.avisos_email
    sessao.commit()
    return usuario


@router.post("/senha", response_model=Token)
def trocar_senha(dados: TrocarSenha, sessao: SessaoDep, usuario: LogadoDep):
    """Troca a própria senha. Sai de todos os aparelhos e devolve um token novo para este."""
    return _abrir_sessao(senhas.trocar(sessao, usuario, dados.senha_atual, dados.nova_senha))


@router.post("/esqueci", response_model=Aviso, status_code=status.HTTP_202_ACCEPTED)
def esqueci_a_senha(dados: PedirLink, sessao: SessaoDep, tarefas: BackgroundTasks):
    """Envia um link por e-mail. A resposta é a mesma quando não existe conta com o endereço."""
    email = senhas.pedir_link(sessao, dados.email)
    if email:
        tarefas.add_task(emails.enviar, email)
    return Aviso(detail="Se houver uma conta com este e-mail, enviamos um link para ele")


@router.post("/redefinir", status_code=status.HTTP_204_NO_CONTENT)
def redefinir_senha(dados: RedefinirSenha, sessao: SessaoDep):
    """Cria a nova senha com o token que chegou por e-mail."""
    senhas.redefinir(sessao, dados.token, dados.nova_senha)
