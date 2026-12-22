"""Hash de senha (Argon2) e tokens de acesso (JWT)."""

from datetime import UTC, datetime, timedelta

import jwt
from pwdlib import PasswordHash

from app.core.config import configuracoes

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


def criar_token(usuario_id: int, perfil: str) -> str:
    agora = datetime.now(UTC)
    dados = {
        "sub": str(usuario_id),
        "perfil": perfil,
        "iat": agora,
        "exp": agora + timedelta(minutes=configuracoes.jwt_expira_minutos),
    }
    return jwt.encode(dados, configuracoes.jwt_segredo, algorithm=configuracoes.jwt_algoritmo)


def ler_token(token: str) -> dict:
    """Valida assinatura e validade. Lança jwt.InvalidTokenError se algo estiver errado."""
    return jwt.decode(
        token,
        configuracoes.jwt_segredo,
        algorithms=[configuracoes.jwt_algoritmo],
        options={"require": ["sub", "exp"]},
    )
