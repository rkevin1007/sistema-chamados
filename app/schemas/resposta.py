from pydantic import BaseModel, ConfigDict, Field


class RespostaSalvar(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    titulo: str = Field(min_length=3, max_length=60, examples=["Reiniciar o roteador"])
    texto: str = Field(
        min_length=5,
        max_length=2000,
        description="{cliente} e {tecnico} viram o primeiro nome de cada um",
        examples=["{cliente}, tire o roteador da tomada por 30 segundos e ligue de novo."],
    )


class RespostaPronta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    titulo: str
    texto: str
