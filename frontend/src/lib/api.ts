// Tipos e chamadas da API FastAPI (main.py).
// Os tipos espelham os modelos Pydantic do back-end.

export type Prioridade = "baixa" | "media" | "alta";
export type StatusChamado = "aberto" | "em_andamento" | "resolvido";

export interface ChamadoCriar {
  titulo: string;
  descricao: string;
  prioridade: Prioridade;
}

export interface Chamado extends ChamadoCriar {
  id: number;
  status: StatusChamado;
  criado_em: string; // datetime ISO enviado pelo FastAPI
}

export interface StatusApi {
  status: string;
  versao: string;
}

export type TipoErro = "offline" | "nao_encontrado" | "validacao" | "desconhecido";

export class ApiError extends Error {
  constructor(
    public tipo: TipoErro,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

const BASE = "/api";

export const MENSAGEM_OFFLINE =
  "Não foi possível conectar à API. Verifique se ela está rodando em localhost:8000.";

async function requisicao<T>(caminho: string, init?: RequestInit): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`${BASE}${caminho}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
      cache: "no-store",
    });
  } catch {
    throw new ApiError("offline", MENSAGEM_OFFLINE);
  }

  if (resposta.ok) {
    return (await resposta.json()) as T;
  }

  // Quando a API está desligada, o proxy do Next responde 500 sem corpo JSON.
  const corpo = await resposta.json().catch(() => null);
  if (resposta.status === 404) {
    throw new ApiError("nao_encontrado", corpo?.detail ?? "Não encontrado");
  }
  if (resposta.status === 422) {
    const detalhes = Array.isArray(corpo?.detail)
      ? corpo.detail.map((d: { msg: string }) => d.msg).join("; ")
      : "Dados inválidos";
    throw new ApiError("validacao", detalhes);
  }
  if (resposta.status >= 500 && !corpo) {
    throw new ApiError("offline", MENSAGEM_OFFLINE);
  }
  throw new ApiError(
    "desconhecido",
    corpo?.detail ?? `Erro inesperado (${resposta.status})`,
  );
}

export const api = {
  status: () => requisicao<StatusApi>("/status"),
  listarChamados: () => requisicao<Chamado[]>("/chamados"),
  buscarChamado: (id: number) => requisicao<Chamado>(`/chamados/${id}`),
  abrirChamado: (dados: ChamadoCriar) =>
    requisicao<Chamado>("/chamados", {
      method: "POST",
      body: JSON.stringify(dados),
    }),
  atualizarStatus: (id: number, status: StatusChamado) =>
    requisicao<Chamado>(`/chamados/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),
};
