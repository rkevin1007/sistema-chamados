"""Ponto de entrada da API. Rode com: uvicorn app.main:app --reload"""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import configuracoes
from app.core.erros import ErroDeNegocio
from app.routers import auth, chamados, indicadores, sistema, usuarios
from app.services.avisos import Vigia


@asynccontextmanager
async def ciclo_de_vida(_: FastAPI) -> AsyncIterator[None]:
    """Roda ao ligar (antes do yield) e ao desligar a API (depois)."""
    vigia = Vigia() if configuracoes.smtp_host else None
    if vigia:
        vigia.iniciar()
    yield
    if vigia:
        vigia.parar()


app = FastAPI(
    lifespan=ciclo_de_vida,
    title=configuracoes.nome_app,
    version=configuracoes.versao,
    description=(
        "API de chamados e ordens de serviço de um provedor de internet. "
        "Use o botão **Authorize** com o email e a senha de um usuário para testar as rotas."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=configuracoes.cors_origens,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Uma foto de 12 MB mais os outros campos do formulário.
CORPO_MAXIMO = 13 * 1024 * 1024


@app.middleware("http")
async def limitar_corpo(requisicao: Request, seguir):
    """Recusa um envio enorme pelo tamanho declarado, antes de receber o arquivo."""
    tamanho = requisicao.headers.get("content-length", "0")
    if not tamanho.isdigit() or int(tamanho) > CORPO_MAXIMO:
        return JSONResponse(status_code=413, content={"detail": "O arquivo é grande demais"})
    return await seguir(requisicao)


@app.exception_handler(ErroDeNegocio)
def tratar_erro_de_negocio(_: Request, erro: ErroDeNegocio) -> JSONResponse:
    # Mesmo formato do HTTPException do FastAPI: {"detail": "..."}
    return JSONResponse(
        status_code=erro.status_code, content={"detail": erro.detalhe}, headers=erro.headers
    )


@app.exception_handler(RequestValidationError)
def tratar_validacao(_: Request, erro: RequestValidationError) -> JSONResponse:
    # 422 no mesmo formato dos outros erros, com a lista de campos inválidos em "erros".
    erros = [
        {
            "campo": ".".join(str(parte) for parte in e["loc"] if parte not in ("body", "query")),
            "mensagem": e["msg"],
        }
        for e in erro.errors()
    ]
    return JSONResponse(status_code=422, content={"detail": "Dados inválidos", "erros": erros})


app.include_router(sistema.router)
app.include_router(auth.router)
app.include_router(chamados.router)
app.include_router(usuarios.router)
app.include_router(indicadores.router)
