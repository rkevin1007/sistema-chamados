"""Envio de e-mail por SMTP. Os textos de cada aviso ficam em quem chama.

O envio roda depois da resposta (BackgroundTasks): o usuário não espera o servidor de
e-mail, e uma falha dele não desfaz o que já foi gravado.
"""

import logging
import smtplib
import ssl
from dataclasses import dataclass
from email.message import EmailMessage
from html import escape

from app.core.config import configuracoes

log = logging.getLogger("uvicorn.error")
TEMPO_LIMITE = 15  # segundos


@dataclass(frozen=True)
class Email:
    para: str
    assunto: str
    texto: str
    # Botão com link para o site: (rótulo, caminho).
    botao: tuple[str, str] | None = None


def _montar(email: Email) -> EmailMessage:
    mensagem = EmailMessage()
    # Uma quebra de linha no assunto poderia criar cabeçalhos falsos.
    mensagem["Subject"] = " ".join(email.assunto.split())
    mensagem["From"] = f"{configuracoes.nome_app} <{configuracoes.email_remetente}>"
    mensagem["To"] = email.para

    paragrafos = email.texto.split("\n\n")
    texto = email.texto
    corpo = "".join(f"<p>{escape(p).replace(chr(10), '<br>')}</p>" for p in paragrafos)
    if email.botao:
        rotulo, caminho = email.botao
        link = configuracoes.site_url.rstrip("/") + caminho
        texto += f"\n\n{rotulo}: {link}"
        corpo += (
            f'<p style="margin:28px 0"><a href="{escape(link)}" style="background:#5b57ea;'
            "color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;"
            f'font-weight:bold">{escape(rotulo)}</a></p>'
        )
    mensagem.set_content(texto)
    mensagem.add_alternative(
        '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;'
        f'color:#1a1b2e;max-width:560px">{corpo}</div>',
        subtype="html",
    )
    return mensagem


def _entregar(mensagem: EmailMessage) -> None:
    c = configuracoes
    contexto = ssl.create_default_context()
    if c.smtp_seguranca == "ssl":
        servidor = smtplib.SMTP_SSL(
            c.smtp_host, c.smtp_porta, timeout=TEMPO_LIMITE, context=contexto
        )
    else:
        servidor = smtplib.SMTP(c.smtp_host, c.smtp_porta, timeout=TEMPO_LIMITE)
    with servidor:
        if c.smtp_seguranca == "starttls":
            servidor.starttls(context=contexto)
        if c.smtp_usuario:
            servidor.login(c.smtp_usuario, c.smtp_senha)
        servidor.send_message(mensagem)


def enviar(email: Email) -> None:
    """Nunca lança erro: registra no log, sem o conteúdo (pode ter um link de senha)."""
    if not configuracoes.smtp_host:
        log.warning("E-mail não enviado (%s): SMTP_HOST não configurado", email.assunto)
        return
    try:
        _entregar(_montar(email))
    except (OSError, smtplib.SMTPException) as erro:
        log.error("Falha ao enviar e-mail (%s): %s", email.assunto, type(erro).__name__)
