"""Hash de senha (Argon2) e tokens de acesso (JWT)."""

from datetime import UTC, datetime, timedelta
from typing import TYPE_CHECKING

import jwt
from pwdlib import PasswordHash

from app.core.config import configuracoes

if TYPE_CHECKING:
    from app.models import Usuario

# Argon2: algoritmo lento de propósito e com "sal" aleatório,
# o que torna inviável descobrir a senha a partir do hash.
_hasher = PasswordHash.recommended()


def gerar_hash_senha(senha: str) -> str:
    return _hasher.hash(senha)


def verificar_senha(senha: str, hash_salvo: str) -> bool:
    return _hasher.verify(senha, hash_salvo)


# Usado para gastar o mesmo tempo quando o email não existe: assim um atacante
# não descobre quais emails estão cadastrados medindo o tempo da resposta.
HASH_FALSO = gerar_hash_senha("senha-que-nao-existe")


# Marca os tokens do link de recuperação: um token de login não serve para trocar a senha
# por ali, e o link do e-mail não serve para entrar no sistema.
PUBLICO_SENHA = "redefinir-senha"


def _assinar(dados: dict, minutos: int) -> str:
    agora = datetime.now(UTC)
    dados = {**dados, "iat": agora, "exp": agora + timedelta(minutes=minutos)}
    return jwt.encode(dados, configuracoes.jwt_segredo, algorithm=configuracoes.jwt_algoritmo)


def criar_token(usuario: "Usuario") -> str:
    dados = {"sub": str(usuario.id), "perfil": usuario.perfil, "v": usuario.versao_sessao}
    return _assinar(dados, configuracoes.jwt_expira_minutos)


def criar_token_senha(usuario: "Usuario") -> str:
    dados = {"sub": str(usuario.id), "aud": PUBLICO_SENHA, "v": usuario.versao_sessao}
    return _assinar(dados, configuracoes.senha_link_minutos)


def ler_token(token: str) -> dict:
    """Valida assinatura e validade. Lança jwt.InvalidTokenError se algo estiver errado."""
    return jwt.decode(
        token,
        configuracoes.jwt_segredo,
        algorithms=[configuracoes.jwt_algoritmo],
        options={"require": ["sub", "exp"]},
    )


def ler_token_senha(token: str) -> dict:
    return jwt.decode(
        token,
        configuracoes.jwt_segredo,
        algorithms=[configuracoes.jwt_algoritmo],
        audience=PUBLICO_SENHA,
        options={"require": ["sub", "exp", "aud"]},
    )
