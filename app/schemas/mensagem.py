from pydantic import BaseModel, ConfigDict, Field

from app.schemas.comum import DataHoraUTC
from app.schemas.usuario import UsuarioResumo


class MensagemCriar(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    texto: str = Field(
        min_length=1, max_length=2000, examples=["Pode me dizer quais luzes estão acesas?"]
    )


class MensagemResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    texto: str
    autor: UsuarioResumo
    criado_em: DataHoraUTC


class MarcarLidas(BaseModel):
    ultima_id: int = Field(ge=1, description="Id da última mensagem que apareceu na tela")


class NaoLidas(BaseModel):
    nao_lidas: int
