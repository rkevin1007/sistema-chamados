from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.comum import DataHoraUTC
from app.schemas.usuario import UsuarioResumo


class MensagemCriar(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    texto: str = Field(
        min_length=1, max_length=2000, examples=["Pode me dizer quais luzes estão acesas?"]
    )


class FotoResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    largura: int
    altura: int


class MensagemResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    texto: str
    foto: FotoResposta | None = Field(description="Tamanho da foto, quando a mensagem tem uma")
    autor: UsuarioResumo
    criado_em: DataHoraUTC


class UltimaMensagem(MensagemResposta):
    """A mensagem mais recente, encurtada: na lista ela é só uma prévia."""

    @field_validator("texto")
    @classmethod
    def encurtar(cls, texto: str) -> str:
        return texto[:200]


class MarcarLidas(BaseModel):
    ultima_id: int = Field(ge=1, description="Id da última mensagem que apareceu na tela")


class NaoLidas(BaseModel):
    nao_lidas: int
