from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.enums import Perfil
from app.schemas.comum import DataHoraUTC

Senha = Field(min_length=8, max_length=128, examples=["senha12345"])
Nome = Field(min_length=3, max_length=100, examples=["Maria Souza"])


class UsuarioResumo(BaseModel):
    """Só o necessário para mostrar quem é (dono do chamado, técnico, autor no histórico)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    perfil: Perfil


class UsuarioResposta(UsuarioResumo):
    email: EmailStr
    ativo: bool
    trocar_senha: bool
    avisos_email: bool
    criado_em: DataHoraUTC


class MinhasPreferencias(BaseModel):
    avisos_email: bool


class RegistrarCliente(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    nome: str = Nome
    email: EmailStr
    senha: str = Senha


class UsuarioCriar(RegistrarCliente):
    """Admin criando um usuário: pode escolher o perfil (ex.: técnico)."""

    perfil: Perfil = Perfil.tecnico


class UsuarioAtualizar(BaseModel):
    """Admin alterando um usuário. Só os campos enviados mudam."""

    model_config = ConfigDict(str_strip_whitespace=True)

    nome: str | None = Field(default=None, min_length=3, max_length=100)
    perfil: Perfil | None = None
    ativo: bool | None = None
