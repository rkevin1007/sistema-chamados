"""Avisos por e-mail para quem está fora do site.

- Na hora: quando um técnico assume o chamado e quando ele é resolvido.
- Mensagens (e visitas, que também viram mensagem): só se ficarem alguns minutos sem ser
  lidas, e um aviso por vez. Quem está conversando no site não recebe nada, e dez mensagens
  seguidas viram um e-mail só.
"""

import logging
import threading
from datetime import datetime, timedelta

from sqlalchemy import and_, func, or_, select
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import configuracoes
from app.db.session import SessionLocal
from app.models import (
    Chamado,
    LeituraConversa,
    Mensagem,
    SituacaoVisita,
    StatusChamado,
    Usuario,
)
from app.models.tempo import agora_utc
from app.services import emails, visitas
from app.services.emails import Email

log = logging.getLogger("uvicorn.error")

INTERVALO = 30  # segundos entre uma conferida e outra
VALIDADE = timedelta(days=1)  # não avisa sobre conversas antigas
RODAPE = "Para não receber estes avisos, desligue em “Sua conta”."


def _primeiro_nome(usuario: Usuario) -> str:
    return usuario.nome.split()[0]


def _email(para: Usuario, chamado: Chamado, assunto: str, texto: str, botao: str) -> Email:
    return Email(
        para=para.email,
        assunto=f"{assunto} (CH-{chamado.id})",
        texto=f"Olá, {_primeiro_nome(para)}!\n\n{texto}\n\n{RODAPE}",
        botao=(botao, f"/chamados/{chamado.id}"),
    )


# ---------------------------------------------------------------- Na hora


def mudou_o_status(chamado: Chamado) -> Email | None:
    """O aviso para o cliente quando alguém assume ou resolve o chamado dele."""
    cliente = chamado.cliente
    if not (cliente.ativo and cliente.avisos_email):
        return None
    if chamado.status == StatusChamado.em_andamento and chamado.tecnico:
        tecnico = _primeiro_nome(chamado.tecnico)
        return _email(
            cliente,
            chamado,
            f"{tecnico} está cuidando do seu chamado",
            f"{tecnico} assumiu “{chamado.titulo}”. Vocês podem conversar pelo site.",
            "Abrir conversa",
        )
    if chamado.status == StatusChamado.resolvido:
        return _email(
            cliente,
            chamado,
            "Seu chamado foi resolvido",
            f"“{chamado.titulo}” foi marcado como resolvido. "
            "Se o problema voltar, abra um novo chamado.",
            "Ver chamado",
        )
    return None


# ---------------------------------------------------------------- Mensagens não lidas


def _mensagem_nao_lida(para: Usuario, chamado: Chamado, ultima: Mensagem, novas: int) -> Email:
    autor = _primeiro_nome(ultima.autor)
    visita = chamado.visita
    if visita and visita.situacao == SituacaoVisita.proposta and para.id == chamado.cliente_id:
        return _email(
            para,
            chamado,
            f"Confirme a visita: {visitas.quando(visita)}",
            f"{autor} propôs uma visita para {visitas.quando(visita)}. "
            "Confirme ou diga qual dia fica melhor.",
            "Responder",
        )
    quantas = "uma mensagem nova" if novas == 1 else f"{novas} mensagens novas"
    previa = ultima.texto[:300] or "(foto)"
    return _email(
        para,
        chamado,
        f"{autor} enviou {quantas}",
        f"Sobre “{chamado.titulo}”, {autor} escreveu:\n\n{previa}",
        "Responder",
    )


def recolher_nao_lidas(sessao: Session, agora: datetime) -> list[Email]:
    """Monta os e-mails pendentes e já marca cada um como avisado."""
    lida = func.coalesce(LeituraConversa.ultima_lida_id, 0)
    avisada = func.coalesce(LeituraConversa.avisada_id, 0)
    pendentes = sessao.execute(
        select(Chamado.id, Usuario.id, func.max(Mensagem.id), func.count())
        .join(Mensagem, Mensagem.chamado_id == Chamado.id)
        .join(Usuario, or_(Usuario.id == Chamado.cliente_id, Usuario.id == Chamado.tecnico_id))
        .outerjoin(
            LeituraConversa,
            and_(
                LeituraConversa.chamado_id == Chamado.id,
                LeituraConversa.usuario_id == Usuario.id,
            ),
        )
        .where(
            Chamado.status == StatusChamado.em_andamento,
            Usuario.ativo,
            Usuario.avisos_email,
            Mensagem.autor_id != Usuario.id,
            Mensagem.id > lida,
            # Já avisou sobre algo que a pessoa ainda não leu: espera ela ler.
            avisada <= lida,
        )
        .group_by(Chamado.id, Usuario.id)
        .having(
            func.min(Mensagem.criado_em) <= agora - timedelta(minutes=configuracoes.avisos_minutos),
            func.max(Mensagem.criado_em) >= agora - VALIDADE,
        )
    ).all()

    prontos = []
    for chamado_id, usuario_id, ultima_id, novas in pendentes:
        leitura = sessao.get(LeituraConversa, (chamado_id, usuario_id), populate_existing=True)
        if leitura is None:
            leitura = LeituraConversa(
                chamado_id=chamado_id, usuario_id=usuario_id, ultima_lida_id=0
            )
            sessao.add(leitura)
        leitura.avisada_id = ultima_id
        email = _mensagem_nao_lida(
            sessao.get_one(Usuario, usuario_id),
            sessao.get_one(Chamado, chamado_id),
            sessao.get_one(Mensagem, ultima_id),
            novas,
        )
        try:
            sessao.commit()  # marca antes de enviar: na dúvida, nunca avisa duas vezes
        except IntegrityError:
            sessao.rollback()  # a pessoa abriu a conversa neste instante: não precisa mais
            continue
        prontos.append(email)
    return prontos


class Vigia:
    """Confere as mensagens não lidas de tempos em tempos, em uma thread ao lado da API."""

    def __init__(self) -> None:
        self._parar = threading.Event()
        self._thread = threading.Thread(target=self._rodar, name="avisos", daemon=True)

    def iniciar(self) -> None:
        self._thread.start()

    def parar(self) -> None:
        self._parar.set()
        self._thread.join(timeout=5)

    def _rodar(self) -> None:
        while not self._parar.wait(INTERVALO):
            try:
                with SessionLocal() as sessao:
                    prontos = recolher_nao_lidas(sessao, agora_utc())
            except SQLAlchemyError as erro:
                log.error("Avisos: falha ao ler o banco (%s)", type(erro).__name__)
                continue  # tenta de novo na próxima volta
            for email in prontos:
                emails.enviar(email)
