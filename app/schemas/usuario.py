from typing import Annotated

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, EmailStr, Field

from app.models.enums import Perfil
from app.schemas.comum import DataHoraUTC

Senha = Field(min_length=8, max_length=128, examples=["senha12345"])
Nome = Field(min_length=3, max_length=100, examples=["Maria Souza"])


def _so_numeros(valor: str) -> str:
    """Aceita "(11) 98765-4321" e guarda "11987654321"."""
    numeros = "".join(c for c in valor if c in "0123456789")
    if len(numeros) not in (10, 11):
        raise ValueError("Informe o telefone com DDD, ex.: (11) 98765-4321")
    return numeros


def _vazio_e_nulo(valor: object) -> object:
    """Campo apagado no formulário chega como "" e vira NULL no banco."""
    return None if isinstance(valor, str) and not valor.strip() else valor


_Telefone = Annotated[
    str, Field(max_length=30, examples=["(11) 98765-4321"]), AfterValidator(_so_numeros)
]
_Endereco = Annotated[
    str, Field(min_length=10, max_length=300, examples=["Rua das Flores, 120, casa 2, Centro"])
]
_Plano = Annotated[str, Field(min_length=2, max_length=60, examples=["Fibra 500 mega"])]

Telefone = Annotated[_Telefone | None, BeforeValidator(_vazio_e_nulo)]
Endereco = Annotated[_Endereco | None, BeforeValidator(_vazio_e_nulo)]
Plano = Annotated[_Plano | None, BeforeValidator(_vazio_e_nulo)]


class UsuarioResumo(BaseModel):
    """Só o necessário para mostrar quem é (dono do chamado, técnico, autor no histórico)."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    perfil: Perfil


class ClienteDoChamado(UsuarioResumo):
    """O dono do chamado com o que o técnico precisa para falar com a pessoa e ir até ela."""

    telefone: str | None
    endereco: str | None
    plano: str | None


class UsuarioResposta(ClienteDoChamado):
    email: EmailStr
    ativo: bool
    trocar_senha: bool
    criado_em: DataHoraUTC


class RegistrarCliente(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    nome: str = Nome
    email: EmailStr
    senha: str = Senha
    telefone: Telefone = None
    endereco: Endereco = None


class MeusDados(BaseModel):
    """O que a própria pessoa pode mudar. Só os campos enviados mudam."""

    model_config = ConfigDict(str_strip_whitespace=True)

    nome: str = Field(default="", min_length=3, max_length=100)
    telefone: Telefone = None
    endereco: Endereco = None


class UsuarioCriar(RegistrarCliente):
    """Admin criando um usuário: pode escolher o perfil (ex.: técnico)."""

    perfil: Perfil = Perfil.tecnico
    plano: Plano = None


class UsuarioAtualizar(MeusDados):
    """Admin alterando um usuário. Só os campos enviados mudam."""

    plano: Plano = None
    perfil: Perfil = Perfil.cliente
    ativo: bool = True
