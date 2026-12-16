from datetime import datetime

from fastapi import FastAPI
from pydantic import BaseModel
from enum import Enum

app = FastAPI(title="Sistema de Chamados")

class Prioridade(str, Enum):
    baixa = "baixa"
    media = "media"
    alta = "alta"


class ChamadoCriar(BaseModel):
    titulo: str
    descricao: str
    prioridade: Prioridade


class Chamado(ChamadoCriar):
    id: int
    status: str
    criado_em: datetime


chamados: list[Chamado] = []
proximo_id = 1


@app.get("/")
def raiz():
    return {"mensagem": "API de chamados no ar"}


@app.get("/status")
def status():
    return {"status": "ok", "versao": "0.1.0"}


@app.post("/chamados", response_model=Chamado, status_code=201)
def abrir_chamado(dados: ChamadoCriar):
    global proximo_id
    chamado = Chamado(
        id=proximo_id,
        status="aberto",
        criado_em=datetime.now(),
        titulo=dados.titulo,
        descricao=dados.descricao,
        prioridade=dados.prioridade,
    )
    chamados.append(chamado)
    proximo_id += 1
    return chamado


@app.get("/chamados", response_model=list[Chamado])
def listar_chamados():
    return chamados