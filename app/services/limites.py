"""Limite de tentativas de senha, por email.

Fica no banco, e não na memória: reiniciar a API não zera a contagem.
"""

import hashlib
import math
from datetime import timedelta

from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from app.core.erros import MuitasTentativas
from app.models import Tentativa
from app.models.tempo import agora_utc

JANELA = timedelta(minutes=15)
SENHAS_ERRADAS = 5


def _chave(email: str) -> str:
    return hashlib.sha256(f"senha:{email}".encode()).hexdigest()


def registrar_senha(sessao: Session, email: str) -> None:
    """Conta esta tentativa e recusa com 429 se passou do máximo.

    Chame antes de conferir uma senha. Se ela estiver certa, chame também `liberar`.

    Grava ANTES de contar: de cem tentativas no mesmo instante, cada uma enxerga as que
    foram gravadas antes dela, e só as primeiras passam.
    """
    chave, agora = _chave(email), agora_utc()
    tentativa = Tentativa(chave=chave, criado_em=agora)
    sessao.add(tentativa)
    sessao.commit()

    total, primeira = sessao.execute(
        select(func.count(), func.min(Tentativa.criado_em)).where(
            Tentativa.chave == chave, Tentativa.criado_em > agora - JANELA
        )
    ).one()
    if total <= SENHAS_ERRADAS:
        return
    # A recusada não conta: insistir não aumenta a espera.
    sessao.delete(tentativa)
    sessao.commit()
    espera = max((primeira or agora) + JANELA - agora, timedelta(seconds=1))
    minutos = math.ceil(espera.total_seconds() / 60)
    raise MuitasTentativas(
        f"Muitas tentativas. Espere {minutos} minuto{'s' if minutos > 1 else ''} e tente de novo",
        segundos=math.ceil(espera.total_seconds()),
    )


def liberar(sessao: Session, email: str) -> None:
    """A pessoa provou quem é: zera a contagem dela e apaga o que já venceu."""
    ids = sessao.scalars(
        select(Tentativa.id)
        .where(
            or_(
                Tentativa.chave == _chave(email),
                Tentativa.criado_em < agora_utc() - JANELA,
            )
        )
        .limit(500)
    ).all()
    if ids:
        sessao.execute(delete(Tentativa).where(Tentativa.id.in_(ids)))
        sessao.commit()
