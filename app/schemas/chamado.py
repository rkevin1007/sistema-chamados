from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import Categoria, Prioridade, StatusChamado
from app.schemas.comum import DataHoraUTC
from app.schemas.mensagem import UltimaMensagem
from app.schemas.ordem import OrdemResumo
from app.schemas.usuario import ClienteDoChamado, UsuarioResumo
from app.schemas.visita import VisitaResposta


class ChamadoCriar(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    titulo: str = Field(min_length=5, max_length=150, examples=["Estou sem internet"])
    descricao: str = Field(
        min_length=10,
        max_length=5000,
        examples=["A luz LOS do roteador está vermelha desde as 8h."],
    )
    categoria: Categoria = Categoria.outro
    prioridade: Prioridade


class ChamadoResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    titulo: str
    descricao: str
    categoria: Categoria
    prioridade: Prioridade
    status: StatusChamado
    cliente: UsuarioResumo
    tecnico: UsuarioResumo | None
    nao_lidas: int = Field(description="Mensagens da conversa que você ainda não leu")
    ultima_mensagem: UltimaMensagem | None = Field(description="Prévia da conversa")
    visita: VisitaResposta | None = Field(description="A visita proposta, confirmada ou feita")
    prazo: DataHoraUTC = Field(description="Até quando o chamado deve estar resolvido")
    nota: int | None = Field(description="Avaliação do cliente, de 1 a 5")
    criado_em: DataHoraUTC
    atualizado_em: DataHoraUTC


class HistoricoResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    status_anterior: StatusChamado | None
    status_novo: StatusChamado
    usuario: UsuarioResumo
    criado_em: DataHoraUTC


class ChamadoDetalhe(ChamadoResposta):
    cliente: ClienteDoChamado
    historico: list[HistoricoResposta]
    ordens: list[OrdemResumo] = Field(description="Uma por visita feita")
    comentario_nota: str | None
    reabrir_ate: DataHoraUTC | None = Field(
        description="Até quando o cliente pode reabrir. Nulo se não está resolvido"
    )


class AtualizarStatus(BaseModel):
    status: StatusChamado


class Reabrir(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    motivo: str = Field(min_length=5, max_length=1000, examples=["Parou de novo hoje cedo."])


class Avaliar(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    nota: int = Field(ge=1, le=5)
    comentario: str = Field(default="", max_length=500)
