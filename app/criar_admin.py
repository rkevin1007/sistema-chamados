"""Cria o primeiro administrador, em um banco sem dados de demonstração.

python -m app.criar_admin

Os outros usuários são criados pelo próprio site.
"""

import sys
from getpass import getpass

from pydantic import ValidationError

from app.core.erros import ErroDeNegocio
from app.db.session import SessionLocal
from app.models import Perfil
from app.schemas.usuario import UsuarioCriar
from app.services.usuarios import criar_usuario


def main() -> int:
    print("Novo administrador")
    nome = input("Nome completo: ")
    email = input("Email: ")
    senha = getpass("Senha (não aparece enquanto você digita): ")
    if getpass("Repita a senha: ") != senha:
        print("As senhas não conferem. Tente de novo.")
        return 1
    try:
        dados = UsuarioCriar(nome=nome, email=email, senha=senha, perfil=Perfil.admin)
        with SessionLocal() as sessao:
            criar_usuario(sessao, dados.nome, dados.email, dados.senha, dados.perfil)
    except ValidationError as erro:
        # Só o nome do campo: a mensagem completa repetiria a senha digitada.
        campos = ", ".join(str(e["loc"][0]) for e in erro.errors())
        print(f"Confira: {campos}. A senha precisa de pelo menos 8 caracteres.")
        return 1
    except ErroDeNegocio as erro:
        print(erro.detalhe)
        return 1
    print("Pronto. Já pode entrar pelo site.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
