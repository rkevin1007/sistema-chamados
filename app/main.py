"""Ponto de entrada da API. Rode com: uvicorn app.main:app --reload"""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import configuracoes
from app.core.erros import ErroDeNegocio
from app.routers import chamados, sistema

app = FastAPI(
    title=configuracoes.nome_app,
    version=configuracoes.versao,
    description="API de chamados e ordens de serviço de um provedor de internet.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=configuracoes.cors_origens,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ErroDeNegocio)
def tratar_erro_de_negocio(_: Request, erro: ErroDeNegocio) -> JSONResponse:
    # Mesmo formato do HTTPException do FastAPI: {"detail": "..."}
    return JSONResponse(status_code=erro.status_code, content={"detail": erro.detalhe})


app.include_router(sistema.router)
app.include_router(chamados.router)
