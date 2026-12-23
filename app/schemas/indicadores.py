from pydantic import BaseModel

from app.models.enums import Prioridade, StatusChamado


class DesempenhoTecnico(BaseModel):
    id: int
    nome: str
    em_andamento: int
    resolvidos: int
    nota_media: float | None  # 1 a 5


class Indicadores(BaseModel):
    total: int
    por_status: dict[StatusChamado, int]
    por_prioridade: dict[Prioridade, int]
    # Relatório cruzado: quantidade por prioridade e status.
    matriz: dict[Prioridade, dict[StatusChamado, int]]
    taxa_resolucao: float  # 0 a 100
    alta_prioridade_aguardando: int
    sem_tecnico: int
    tempo_medio_resolucao_horas: float | None
    vencidos: int  # em aberto e fora do prazo
    resolvidos_no_prazo: float | None  # 0 a 100
    nota_media: float | None  # 1 a 5
    avaliacoes: int
    tecnicos: list[DesempenhoTecnico]
