"""Troca de senha e senha provisória.

Toda mudança de senha aumenta `versao_sessao`. Os tokens guardam a versão em que foram
criados, então os logins antigos param de valer.
"""

import secrets

from sqlalchemy.orm import Session

from app.core.erros import Conflito, DadosInvalidos
from app.core.seguranca import gerar_hash_senha, verificar_senha
from app.models import Usuario
from app.services import limites
from app.services.usuarios import buscar_usuario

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
