import type { Categoria, Chamado, Prioridade, StatusChamado } from "./api";

// Os valores da API continuam os mesmos (aberto, em_andamento, resolvido).
// Só o texto mostrado muda: "Aguardando" não se confunde com o botão "Abrir chamado".
// cor = ícone; tinta = etiqueta (fundo + texto). As classes seguem o tema claro/escuro.
export const STATUS: Record<StatusChamado, { rotulo: string; cor: string; tinta: string }> = {
  aberto: { rotulo: "Aguardando", cor: "text-suave", tinta: "bg-hover text-texto-2" },
  em_andamento: { rotulo: "Em atendimento", cor: "text-ligacao", tinta: "bg-tinta text-ligacao" },
  resolvido: { rotulo: "Resolvido", cor: "text-sucesso", tinta: "bg-sucesso-tinta text-sucesso" },
};

export const ORDEM_STATUS: StatusChamado[] = ["aberto", "em_andamento", "resolvido"];

export const PRIORIDADE: Record<
  Prioridade,
  { rotulo: string; descricao: string; cor: string; peso: number }
> = {
  baixa: {
    rotulo: "Baixa",
    descricao: "Dúvidas e pedidos sem urgência",
    cor: "text-suave",
    peso: 1,
  },
  media: {
    rotulo: "Média",
    descricao: "Lenta ou instável, mas funcionando",
    cor: "text-texto-2",
    peso: 2,
  },
  alta: {
    rotulo: "Alta",
    descricao: "Sem internet ou serviço parado",
    cor: "text-alerta",
    peso: 3,
  },
};

/** O motivo do chamado. A dica aparece só para a equipe: por onde começar o atendimento. */
export const CATEGORIA: Record<Categoria, { rotulo: string; dica: string }> = {
  sem_internet: {
    rotulo: "Sem internet",
    dica: "Comece pela conversa: peça para reiniciar o roteador e enviar uma foto das luzes.",
  },
  internet_lenta: {
    rotulo: "Internet lenta",
    dica: "Comece pela conversa: peça um teste de velocidade com o cabo ligado no roteador.",
  },
  configuracao: {
    rotulo: "Ajuda para configurar",
    dica: "Costuma se resolver só pela conversa, com o passo a passo.",
  },
  visita: { rotulo: "Visita técnica", dica: "Entenda o serviço pela conversa e depois use “Propor visita”." },
  outro: { rotulo: "Outro assunto", dica: "Use a conversa para entender melhor o pedido." },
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

/** "11987654321" vira "(11) 98765-4321". Serve também enquanto a pessoa digita. */
export function formatarTelefone(texto: string) {
  const n = texto.replace(/\D/g, "").slice(0, 11);
  if (n.length <= 2) return n;
  const meio = n.length === 11 ? 7 : 6;
  return `(${n.slice(0, 2)}) ${n.slice(2, meio)}${n.length > meio ? `-${n.slice(meio)}` : ""}`;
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

/** "22 de dezembro de 2026 às 14:05". */
export function formatarDataCompleta(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeStyle: "short" }).format(Date.parse(iso));
}

const formatoHora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit" });
const formatoDia = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long" });

export function formatarHora(iso: string) {
  return formatoHora.format(Date.parse(iso));
}

const formatoDiaCurto = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });

/** "20 de dez de 2026". */
export function formatarDiaCurto(iso: string) {
  return formatoDiaCurto.format(Date.parse(iso)).replaceAll(".", "");
}

/** "Hoje", "Ontem" ou "20 de dezembro". */
export function formatarDia(iso: string) {
  const data = new Date(iso);
  const ontem = new Date();
  if (data.toDateString() === ontem.toDateString()) return "Hoje";
  ontem.setDate(ontem.getDate() - 1);
  return data.toDateString() === ontem.toDateString() ? "Ontem" : formatoDia.format(data);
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
