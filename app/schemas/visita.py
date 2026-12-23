from datetime import date

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import Periodo, SituacaoVisita


class VisitaPropor(BaseModel):
    data: date = Field(examples=["2027-01-15"])
    periodo: Periodo


class VisitaConfirmar(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    endereco: str = Field(
        min_length=10, max_length=300, examples=["Rua das Flores, 120, casa 2, Centro"]
    )


class VisitaRecusar(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    motivo: str = Field(default="", max_length=500, examples=["Consigo na quinta à tarde."])


class VisitaResposta(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    data: date
    periodo: Periodo
    situacao: SituacaoVisita
    endereco: str | None
