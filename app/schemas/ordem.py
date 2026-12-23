from pydantic import BaseModel, ConfigDict, Field

from app.schemas.comum import DataHoraUTC
from app.schemas.usuario import ClienteDoChamado, UsuarioResumo
from app.schemas.visita import VisitaResposta


class OrdemResumo(BaseModel):
    """O suficiente para mostrar o link da ordem dentro do chamado."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    resolvido: bool
    criado_em: DataHoraUTC


class FotoOrdemResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    largura: int
    altura: int


class OrdemResposta(OrdemResumo):
    chamado_id: int
    titulo: str = Field(description="Título do chamado")
    cliente: ClienteDoChamado
    tecnico: UsuarioResumo
    visita: VisitaResposta
    servico: str
    material: str
    assinado_por: str
    fotos: list[FotoOrdemResposta]
