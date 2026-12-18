"""Dependências reutilizadas pelas rotas (injetadas com Depends)."""

from typing import Annotated

import jwt
from fastapi import Depends
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.erros import NaoAutenticado, SemPermissao
from app.core.seguranca import ler_token
from app.db.session import obter_sessao
from app.models import Perfil, Usuario

# Lê o cabeçalho "Authorization: Bearer <token>". O tokenUrl faz o botão
# "Authorize" do Swagger (/docs) saber onde fazer login.
oauth2 = OAuth2PasswordBearer(tokenUrl="/auth/login", auto_error=False)

SessaoDep = Annotated[Session, Depends(obter_sessao)]


def usuario_atual(token: Annotated[str | None, Depends(oauth2)], sessao: SessaoDep) -> Usuario:
    if not token:
        raise NaoAutenticado("Faça login para continuar")
    try:
        dados = ler_token(token)
        usuario_id = int(dados["sub"])
    except (jwt.InvalidTokenError, ValueError):
        raise NaoAutenticado("Sessão inválida ou expirada. Faça login novamente") from None

    usuario = sessao.get(Usuario, usuario_id)
    # Usuário desativado perde o acesso na hora, mesmo com token ainda válido.
    if usuario is None or not usuario.ativo:
        raise NaoAutenticado("Sessão inválida ou expirada. Faça login novamente")
    return usuario


UsuarioDep = Annotated[Usuario, Depends(usuario_atual)]


def exigir_perfil(*perfis: Perfil):
    """Cria uma dependência que só deixa passar os perfis informados (senão, 403)."""

    def verificar(usuario: UsuarioDep) -> Usuario:
        if usuario.perfil not in perfis:
            raise SemPermissao("Seu perfil não tem permissão para esta ação")
        return usuario

    return verificar


ClienteDep = Annotated[Usuario, Depends(exigir_perfil(Perfil.cliente))]
EquipeDep = Annotated[Usuario, Depends(exigir_perfil(Perfil.tecnico, Perfil.admin))]
AdminDep = Annotated[Usuario, Depends(exigir_perfil(Perfil.admin))]
