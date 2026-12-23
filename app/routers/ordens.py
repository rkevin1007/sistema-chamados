from typing import Annotated

from fastapi import APIRouter, File, Form, Response, UploadFile, status
from pydantic import StringConstraints

from app.core.deps import EquipeDep, SessaoDep, UsuarioDep
from app.core.imagens import resposta_imagem
from app.schemas.ordem import OrdemResposta
from app.services import ordens as servico_ordens

router = APIRouter(prefix="/chamados/{chamado_id}/ordens", tags=["Ordens de serviço"])


def _texto(minimo: int, maximo: int):
    return StringConstraints(strip_whitespace=True, min_length=minimo, max_length=maximo)


@router.post("", response_model=OrdemResposta, status_code=status.HTTP_201_CREATED)
def registrar_ordem(
    chamado_id: int,
    sessao: SessaoDep,
    usuario: EquipeDep,
    servico: Annotated[str, _texto(10, 2000), Form(description="O que foi feito")],
    assinado_por: Annotated[str, _texto(3, 100), Form(description="Quem assinou")],
    assinatura: Annotated[UploadFile, File(description="Desenho da assinatura, em PNG")],
    resolvido: Annotated[bool, Form(description="Falso se ainda falta algo")],
    material: Annotated[str, _texto(0, 1000), Form(description="Material usado")] = "",
    fotos: Annotated[list[UploadFile], File(max_length=4, description="Até 4 fotos")] = [],  # noqa: B006
):
    """Encerra a visita confirmada. Se o problema acabou, o chamado também é resolvido."""
    return servico_ordens.registrar(
        sessao,
        usuario,
        chamado_id,
        servico=servico,
        material=material,
        resolvido=resolvido,
        assinado_por=assinado_por,
        assinatura=assinatura.file.read(),
        fotos=[foto.file.read() for foto in fotos],
    )


@router.get("/{ordem_id}", response_model=OrdemResposta)
def buscar_ordem(chamado_id: int, ordem_id: int, sessao: SessaoDep, usuario: UsuarioDep):
    """A equipe e o cliente dono do chamado podem ver."""
    return servico_ordens.buscar(sessao, usuario, chamado_id, ordem_id)


@router.get("/{ordem_id}/assinatura", response_class=Response)
def ver_assinatura(chamado_id: int, ordem_id: int, sessao: SessaoDep, usuario: UsuarioDep):
    dados = servico_ordens.ler_assinatura(sessao, usuario, chamado_id, ordem_id)
    return resposta_imagem(dados, "image/png")


@router.get("/{ordem_id}/fotos/{foto_id}", response_class=Response)
def ver_foto_da_ordem(
    chamado_id: int, ordem_id: int, foto_id: int, sessao: SessaoDep, usuario: UsuarioDep
):
    return resposta_imagem(servico_ordens.ler_foto(sessao, usuario, chamado_id, ordem_id, foto_id))
