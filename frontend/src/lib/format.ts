import type { Chamado, Prioridade, StatusChamado } from "./api";

// Os valores da API continuam os mesmos (aberto, em_andamento, resolvido).
// Só o texto mostrado muda: "Aguardando" não se confunde com o botão "Abrir chamado".
// cor = ícone e texto; barra = gráficos. As classes seguem o tema claro/escuro.
export const STATUS: Record<StatusChamado, { rotulo: string; cor: string; barra: string }> = {
  aberto: { rotulo: "Aguardando", cor: "text-suave", barra: "bg-suave" },
  em_andamento: { rotulo: "Em atendimento", cor: "text-destaque", barra: "bg-destaque" },
  resolvido: { rotulo: "Resolvido", cor: "text-sucesso", barra: "bg-sucesso" },
};

export const ORDEM_STATUS: StatusChamado[] = ["aberto", "em_andamento", "resolvido"];

/** Próximo passo natural do atendimento e o texto do botão que leva até ele. */
export const PROXIMO_PASSO: Record<
  StatusChamado,
  { status: StatusChamado; acao: string; curta: string }
> = {
  aberto: { status: "em_andamento", acao: "Iniciar atendimento", curta: "Iniciar" },
  em_andamento: { status: "resolvido", acao: "Marcar como resolvido", curta: "Resolver" },
  resolvido: { status: "aberto", acao: "Reabrir", curta: "Reabrir" },
};

export const PRIORIDADE: Record<
  Prioridade,
  { rotulo: string; descricao: string; cor: string; barra: string; peso: number }
> = {
  baixa: {
    rotulo: "Baixa",
    descricao: "Dúvidas e pedidos sem urgência",
    cor: "text-apagado",
    barra: "bg-apagado",
    peso: 1,
  },
  media: {
    rotulo: "Média",
    descricao: "Lenta ou instável, mas funcionando",
    cor: "text-texto-2",
    barra: "bg-texto-2",
    peso: 2,
  },
  alta: {
    rotulo: "Alta",
    descricao: "Sem internet ou serviço parado",
    cor: "text-alerta",
    barra: "bg-alerta",
    peso: 3,
  },
};

export const ORDEM_PRIORIDADE: Prioridade[] = ["alta", "media", "baixa"];

/** Alta prioridade primeiro; dentro da mesma prioridade, o mais antigo primeiro. */
export function ordenarPorUrgencia(a: Chamado, b: Chamado) {
  const diff = PRIORIDADE[b.prioridade].peso - PRIORIDADE[a.prioridade].peso;
  if (diff !== 0) return diff;
  return Date.parse(a.criado_em) - Date.parse(b.criado_em);
}

/** Código curto do chamado: CH-12. */
export function codigo(id: number) {
  return `CH-${id}`;
}

const formatoData = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export function formatarData(iso: string) {
  return formatoData.format(Date.parse(iso)).replace(".", "");
}

/** "agora", "5 min", "3 h", "2 d". Recebe o "agora" para não ler o relógio na renderização do servidor. */
export function idade(iso: string, agora: number | null) {
  if (agora === null) return "";
  const minutos = Math.max(0, Math.floor((agora - Date.parse(iso)) / 60000));
  if (minutos < 1) return "agora";
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `${horas} h`;
  return `${Math.floor(horas / 24)} d`;
}

/** "há 5 minutos", "há 3 horas"... */
export function tempoDecorrido(iso: string, agora: number | null) {
  if (agora === null) return "";
  const minutos = Math.max(0, Math.floor((agora - Date.parse(iso)) / 60000));
  if (minutos < 1) return "agora mesmo";
  if (minutos < 60) return `há ${minutos} ${minutos === 1 ? "minuto" : "minutos"}`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `há ${horas} ${horas === 1 ? "hora" : "horas"}`;
  const dias = Math.floor(horas / 24);
  return `há ${dias} ${dias === 1 ? "dia" : "dias"}`;
}
