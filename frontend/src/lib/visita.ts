import type { Chamado, Periodo, Visita } from "./api";

// A data da visita chega como "2027-01-15": um dia do calendário, sem hora nem fuso.
// new Date("2027-01-15") viraria a noite do dia 14 no Brasil, por isso a leitura é por partes.

export const PERIODO: Record<Periodo, { rotulo: string; descricao: string }> = {
  manha: { rotulo: "Manhã", descricao: "das 8h às 12h" },
  tarde: { rotulo: "Tarde", descricao: "das 13h às 18h" },
};

export function lerDia(data: string) {
  const [ano, mes, dia] = data.split("-").map(Number);
  return new Date(ano, mes - 1, dia);
}

/** O contrário de lerDia: Date para "2027-01-15". */
export function escreverDia(dia: Date) {
  return [dia.getFullYear(), dia.getMonth() + 1, dia.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

export function somarDias(dia: Date, dias: number) {
  return new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + dias);
}

const formatoLongo = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long" });
const formatoCurto = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric", month: "short" });

function relativo(data: string) {
  const hoje = new Date();
  if (data === escreverDia(hoje)) return "Hoje";
  return data === escreverDia(somarDias(hoje, 1)) ? "Amanhã" : null;
}

const comMaiuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

/** "Hoje", "Amanhã" ou "Sexta, 15 de janeiro". */
export function diaDaVisita(data: string) {
  return relativo(data) ?? comMaiuscula(formatoLongo.format(lerDia(data)).replace("-feira", ""));
}

/** Para espaços pequenos: "Amanhã, manhã" ou "Sex, 15 de jan, manhã". */
export function visitaCurta(visita: Visita) {
  const dia = relativo(visita.data) ?? comMaiuscula(formatoCurto.format(lerDia(visita.data)).replaceAll(".", ""));
  return `${dia}, ${PERIODO[visita.periodo].rotulo.toLowerCase()}`;
}

/** Por extenso e com o ano, para documentos: "sexta-feira, 15 de janeiro de 2027". */
export function diaPorExtenso(data: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "full" }).format(lerDia(data));
}

/** Hoje é o dia da visita, ou ele já passou. */
export function jaChegou(visita: Visita) {
  return visita.data <= escreverDia(new Date());
}

export function jaPassou(visita: Visita) {
  return visita.data < escreverDia(new Date());
}

/** A visita que está valendo num chamado em atendimento (proposta ou confirmada). */
export function visitaAtiva(chamado: Chamado) {
  const { visita, status } = chamado;
  return status === "em_andamento" && (visita?.situacao === "proposta" || visita?.situacao === "confirmada")
    ? visita
    : null;
}

export function temVisitaMarcada(chamado: Chamado) {
  return visitaAtiva(chamado)?.situacao === "confirmada";
}
