from fastapi import APIRouter

from app.core.config import configuracoes

router = APIRouter(tags=["Sistema"])


@router.get("/")
def raiz():
    return {"mensagem": "API de chamados no ar", "documentacao": "/docs"}


@router.get("/status")
def status():
    return {"status": "ok", "versao": configuracoes.versao}
