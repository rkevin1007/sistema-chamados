"""Ordem de serviço: o técnico registra o que fez na visita e o cliente assina na tela."""

from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.erros import Conflito, NaoEncontrado, SemPermissao
from app.models import (
    FotoOrdem,
    Mensagem,
    OrdemServico,
    SituacaoVisita,
    StatusChamado,
    Usuario,
)
from app.models.tempo import hoje
from app.services import fotos as imagens
from app.services.chamados import buscar_chamado, mudar_status, travar_chamado


def registrar(
    sessao: Session,
    usuario: Usuario,
    chamado_id: int,
    *,
    servico: str,
    material: str,
    resolvido: bool,
    assinado_por: str,
    assinatura: bytes,
    fotos: Sequence[bytes],
) -> OrdemServico:
    travar_chamado(sessao, chamado_id)
    chamado = buscar_chamado(sessao, usuario, chamado_id)
    if chamado.status != StatusChamado.em_andamento:
        raise Conflito("A ordem de serviço só pode ser preenchida durante o atendimento")
    if chamado.tecnico_id != usuario.id:
        raise SemPermissao("Só o técnico responsável preenche a ordem de serviço")
    visita = chamado.visita
    if visita is None or visita.situacao != SituacaoVisita.confirmada:
        raise Conflito("Não há visita confirmada neste chamado")
    if visita.data > hoje():
        raise Conflito("A visita ainda não chegou. Preencha no dia combinado")

    ordem = OrdemServico(
        chamado_id=chamado.id,
        visita=visita,
        tecnico_id=usuario.id,
        servico=servico,
        material=material,
        resolvido=resolvido,
        assinado_por=assinado_por,
        assinatura=imagens.preparar_assinatura(assinatura),
        fotos=[FotoOrdem(**imagens.reduzir(conteudo)) for conteudo in fotos],
    )
    chamado.ordens.append(ordem)
    visita.situacao = SituacaoVisita.realizada

    # O cliente fica sabendo pela conversa, como em cada passo da visita.
    texto = f"Visita feita. {servico}"
    if not resolvido:
        texto += "\n\nAinda falta uma parte. Vamos combinar o próximo passo por aqui."
    sessao.add(Mensagem(chamado_id=chamado.id, autor_id=usuario.id, texto=texto))
    if resolvido:
        mudar_status(chamado, usuario, StatusChamado.resolvido)
    sessao.commit()
    return buscar(sessao, usuario, chamado_id, ordem.id)


def buscar(sessao: Session, usuario: Usuario, chamado_id: int, ordem_id: int) -> OrdemServico:
    chamado = buscar_chamado(sessao, usuario, chamado_id)  # 404 se o cliente não for o dono
    ordem = sessao.scalar(
        select(OrdemServico)
        .where(OrdemServico.id == ordem_id, OrdemServico.chamado_id == chamado_id)
        .options(
            selectinload(OrdemServico.visita),
            selectinload(OrdemServico.tecnico),
            selectinload(OrdemServico.fotos),
        )
        .execution_options(populate_existing=True)
    )
    if ordem is None:
        raise NaoEncontrado("Ordem de serviço não encontrada")
    ordem.titulo = chamado.titulo
    ordem.cliente = chamado.cliente
    return ordem


def ler_assinatura(sessao: Session, usuario: Usuario, chamado_id: int, ordem_id: int) -> bytes:
    return buscar(sessao, usuario, chamado_id, ordem_id).assinatura


def ler_foto(
    sessao: Session, usuario: Usuario, chamado_id: int, ordem_id: int, foto_id: int
) -> bytes:
    for foto in buscar(sessao, usuario, chamado_id, ordem_id).fotos:
        if foto.id == foto_id:
            return foto.dados
    raise NaoEncontrado("Foto não encontrada")
