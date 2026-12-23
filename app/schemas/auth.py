from pydantic import BaseModel, Field

from app.schemas.usuario import Senha, UsuarioResposta


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expira_em_minutos: int
    usuario: UsuarioResposta


class TrocarSenha(BaseModel):
    senha_atual: str = Field(max_length=128)
    nova_senha: str = Senha


class SenhaProvisoria(BaseModel):
    senha: str
