from datetime import datetime
from enum import Enum

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel

app = FastAPI(title="Sistema de Chamados")


class Prioridade(str, Enum):
    baixa = "baixa"
    media = "media"
    alta = "alta"


class StatusChamado(str, Enum):
    aberto = "aberto"
    em_andamento = "em_andamento"
    resolvido = "resolvido"


class ChamadoCriar(BaseModel):
    titulo: str
    descricao: str
    prioridade: Prioridade


class Chamado(ChamadoCriar):
    id: int
    status: StatusChamado
    criado_em: datetime


class AtualizarStatus(BaseModel):
    status: StatusChamado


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
        status=StatusChamado.aberto,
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


@app.get("/chamados/{chamado_id}", response_model=Chamado)
def buscar_chamado(chamado_id: int):
    for chamado in chamados:
        if chamado.id == chamado_id:
            return chamado
    raise HTTPException(status_code=404, detail="Chamado não encontrado")


@app.patch("/chamados/{chamado_id}/status", response_model=Chamado)
def atualizar_status(chamado_id: int, dados: AtualizarStatus):
    for chamado in chamados:
        if chamado.id == chamado_id:
            chamado.status = dados.status
            return chamado
    raise HTTPException(status_code=404, detail="Chamado não encontrado")