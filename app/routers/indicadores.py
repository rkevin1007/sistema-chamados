from fastapi import APIRouter

from app.core.deps import AdminDep, SessaoDep
from app.schemas.indicadores import Indicadores
from app.services.indicadores import calcular_indicadores

router = APIRouter(prefix="/indicadores", tags=["Indicadores (admin)"])


@router.get("", response_model=Indicadores)
def indicadores(sessao: SessaoDep, _: AdminDep):
    return calcular_indicadores(sessao)
