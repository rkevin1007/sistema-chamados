"""Depois de resolvido: o cliente dá uma nota ou avisa que o problema voltou."""

from sqlalchemy import update
from sqlalchemy.orm import Session

from app.core.erros import Conflito
from app.models import Chamado, Mensagem, StatusChamado, Usuario
from app.models.tempo import agora_utc
from app.services.chamados import buscar_chamado, mudar_status, travar_chamado


def reabrir(sessao: Session, cliente: Usuario, chamado_id: int, motivo: str) -> Chamado:
    """O chamado volta para o mesmo técnico, e o motivo entra na conversa."""
    travar_chamado(sessao, chamado_id)
    chamado = buscar_chamado(sessao, cliente, chamado_id)
    if chamado.status != StatusChamado.resolvido:
        raise Conflito("Este chamado já está em aberto")
    if chamado.reabrir_ate < agora_utc():
        raise Conflito("O prazo para reabrir este chamado terminou. Abra um novo chamado")

    mudar_status(chamado, cliente, StatusChamado.aberto)
    sessao.add(Mensagem(chamado_id=chamado_id, autor=cliente, texto=f"O problema voltou. {motivo}"))
    sessao.commit()
    return buscar_chamado(sessao, cliente, chamado_id)


def avaliar(
    sessao: Session, cliente: Usuario, chamado_id: int, nota: int, comentario: str
) -> Chamado:
    """Nota de 1 a 5. Enviar de novo troca a anterior."""
    travar_chamado(sessao, chamado_id)
    chamado = buscar_chamado(sessao, cliente, chamado_id)
    if chamado.status != StatusChamado.resolvido:
        raise Conflito("A avaliação abre quando o chamado for resolvido")
    # "atualizado_em" fica como está: nos resolvidos, ele é a hora em que o chamado terminou.
    sessao.execute(
        update(Chamado)
        .where(Chamado.id == chamado_id)
        .values(nota=nota, comentario_nota=comentario or None, atualizado_em=Chamado.atualizado_em)
    )
    sessao.commit()
    return buscar_chamado(sessao, cliente, chamado_id)
