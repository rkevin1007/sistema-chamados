"""Regras de negócio dos usuários e do login."""

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.erros import Conflito, NaoAutenticado, NaoEncontrado, SemPermissao
from app.core.seguranca import HASH_FALSO, gerar_hash_senha, verificar_senha
from app.models import Perfil, Usuario
from app.schemas.usuario import MeusDados, RegistrarCliente, UsuarioAtualizar
from app.services import limites


def normalizar_email(email: str) -> str:
    return email.strip().lower()


def criar_usuario(
    sessao: Session, nome: str, email: str, senha: str, perfil: Perfil, **contato: str | None
) -> Usuario:
    email = normalizar_email(email)
    if sessao.scalar(select(Usuario.id).where(Usuario.email == email)):
        raise Conflito("Já existe uma conta com este email")
    usuario = Usuario(
        nome=nome, email=email, senha_hash=gerar_hash_senha(senha), perfil=perfil, **contato
    )
    sessao.add(usuario)
    sessao.commit()
    sessao.refresh(usuario)
    return usuario


def cadastrar(sessao: Session, dados: RegistrarCliente, perfil: Perfil) -> Usuario:
    """Cria a conta com os dados de contato que vieram no formulário."""
    contato = dados.model_dump(exclude={"nome", "email", "senha", "perfil"})
    return criar_usuario(sessao, dados.nome, dados.email, dados.senha, perfil, **contato)


def autenticar(sessao: Session, email: str, senha: str) -> Usuario:
    email = normalizar_email(email)
    limites.registrar_senha(sessao, email)
    usuario = sessao.scalar(select(Usuario).where(Usuario.email == email))
    # Verifica um hash mesmo quando o email não existe, para a resposta levar o
    # mesmo tempo nos dois casos. A mensagem também é a mesma: não revela se o email existe.
    senha_ok = verificar_senha(senha, usuario.senha_hash if usuario else HASH_FALSO)
    if usuario is None or not senha_ok:
        raise NaoAutenticado("Email ou senha incorretos")
    limites.liberar(sessao, email)
    if not usuario.ativo:
        raise SemPermissao("Sua conta está desativada. Fale com o administrador")
    return usuario


def listar_usuarios(
    sessao: Session,
    *,
    perfil: Perfil | None,
    ativo: bool | None,
    busca: str | None,
    pagina: int,
    tamanho: int,
) -> tuple[list[Usuario], int]:
    consulta = select(Usuario)
    if perfil:
        consulta = consulta.where(Usuario.perfil == perfil)
    if ativo is not None:
        consulta = consulta.where(Usuario.ativo == ativo)
    if busca:
        termo = f"%{busca.strip()}%"
        consulta = consulta.where(or_(Usuario.nome.ilike(termo), Usuario.email.ilike(termo)))

    total = sessao.scalar(select(func.count()).select_from(consulta.subquery())) or 0
    itens = sessao.scalars(
        consulta.order_by(Usuario.nome).offset((pagina - 1) * tamanho).limit(tamanho)
    ).all()
    return list(itens), total


def buscar_usuario(sessao: Session, usuario_id: int) -> Usuario:
    usuario = sessao.get(Usuario, usuario_id)
    if usuario is None:
        raise NaoEncontrado("Usuário não encontrado")
    return usuario


def atualizar_usuario(
    sessao: Session, admin: Usuario, usuario_id: int, dados: UsuarioAtualizar
) -> Usuario:
    usuario = buscar_usuario(sessao, usuario_id)
    mudancas = dados.model_dump(exclude_unset=True)

    # Impede o admin de se trancar para fora do sistema.
    if usuario.id == admin.id and (
        mudancas.get("ativo") is False or mudancas.get("perfil", Perfil.admin) != Perfil.admin
    ):
        raise Conflito("Você não pode desativar nem rebaixar a própria conta")

    return _gravar(sessao, usuario, mudancas)


def atualizar_meus_dados(sessao: Session, usuario: Usuario, dados: MeusDados) -> Usuario:
    return _gravar(sessao, usuario, dados.model_dump(exclude_unset=True))


def _gravar(sessao: Session, usuario: Usuario, mudancas: dict) -> Usuario:
    for campo, valor in mudancas.items():
        setattr(usuario, campo, valor)
    sessao.commit()
    sessao.refresh(usuario)
    return usuario
