"""Troca, recuperação e redefinição de senha.

Toda mudança de senha aumenta `versao_sessao`. Os tokens guardam a versão em que foram
criados, então os logins antigos (e os links de recuperação já enviados) param de valer.
"""

import secrets

import jwt
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import configuracoes
from app.core.erros import Conflito, DadosInvalidos
from app.core.seguranca import (
    criar_token_senha,
    gerar_hash_senha,
    ler_token_senha,
    verificar_senha,
)
from app.models import Usuario
from app.services import limites
from app.services.emails import Email
from app.services.usuarios import buscar_usuario, normalizar_email

# Sem caracteres que se confundem ao ditar ou copiar (0/o, 1/l/i).
LETRAS = "abcdefghjkmnpqrstuvwxyz23456789"


def _definir(usuario: Usuario, nova: str, *, provisoria: bool = False) -> None:
    usuario.senha_hash = gerar_hash_senha(nova)
    usuario.versao_sessao += 1
    usuario.trocar_senha = provisoria


def trocar(sessao: Session, usuario: Usuario, atual: str, nova: str) -> Usuario:
    limites.registrar_senha(sessao, usuario.email)
    if not verificar_senha(atual, usuario.senha_hash):
        raise DadosInvalidos("A senha atual está incorreta")
    limites.liberar(sessao, usuario.email)
    if atual == nova:
        raise DadosInvalidos("Escolha uma senha diferente da atual")
    _definir(usuario, nova)
    sessao.commit()
    return usuario


def pedir_link(sessao: Session, email: str) -> Email | None:
    """Monta o e-mail com o link, ou None se não há conta ativa com esse endereço.

    Quem chama responde igual nos dois casos, para não revelar quem tem conta.
    """
    email = normalizar_email(email)
    limites.registrar_link(sessao, email)
    usuario = sessao.scalar(select(Usuario).where(Usuario.email == email))
    if usuario is None or not usuario.ativo:
        return None
    minutos = configuracoes.senha_link_minutos
    return Email(
        para=usuario.email,
        assunto="Crie uma nova senha",
        texto=(
            f"Olá, {usuario.nome.split()[0]}!\n\n"
            "Recebemos um pedido para criar uma nova senha para a sua conta. "
            f"O link abaixo vale por {minutos} minutos e só pode ser usado uma vez.\n\n"
            "Se não foi você, ignore este e-mail: sua senha continua a mesma."
        ),
        # Depois do "#": o navegador não envia esta parte a nenhum servidor, então o
        # token não aparece em logs.
        botao=("Criar nova senha", f"/redefinir-senha#{criar_token_senha(usuario)}"),
    )


def redefinir(sessao: Session, token: str, nova: str) -> None:
    invalido = "Este link venceu ou já foi usado. Peça um novo"
    try:
        dados = ler_token_senha(token)
        usuario = sessao.get(Usuario, int(dados["sub"]), with_for_update=True)
    except (jwt.InvalidTokenError, ValueError):
        raise DadosInvalidos(invalido) from None
    if usuario is None or not usuario.ativo or dados.get("v") != usuario.versao_sessao:
        raise DadosInvalidos(invalido)
    _definir(usuario, nova)
    sessao.commit()
    limites.liberar(sessao, usuario.email)  # quem errou a senha várias vezes já pode entrar


def gerar_provisoria(sessao: Session, admin: Usuario, usuario_id: int) -> str:
    """O admin entrega esta senha à pessoa, que cria a própria no primeiro acesso."""
    usuario = buscar_usuario(sessao, usuario_id)
    if usuario.id == admin.id:
        raise Conflito("Para mudar a sua própria senha, use a tela Sua conta")
    senha = "".join(secrets.choice(LETRAS) for _ in range(10))
    _definir(usuario, senha, provisoria=True)
    sessao.commit()
    limites.liberar(sessao, usuario.email)
    return senha
