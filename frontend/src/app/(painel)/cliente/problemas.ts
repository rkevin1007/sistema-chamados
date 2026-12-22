import { CalendarClock, Gauge, MessageCircleQuestion, WifiOff, type LucideIcon } from "lucide-react";
import type { Prioridade } from "@/lib/api";

export type Problema = {
  /** Vai no endereço: /cliente/novo?tipo=sem-internet */
  tipo: string;
  rotulo: string;
  /** Título já preenchido no formulário (o cliente pode mudar). */
  titulo: string;
  prioridade: Prioridade;
  icone: LucideIcon;
};

/** Os motivos mais comuns. Escolher um já preenche o título e a urgência. */
export const PROBLEMAS: Problema[] = [
  { tipo: "sem-internet", rotulo: "Estou sem internet", titulo: "Estou sem internet", prioridade: "alta", icone: WifiOff },
  { tipo: "lenta", rotulo: "A internet está lenta", titulo: "Internet lenta", prioridade: "media", icone: Gauge },
  { tipo: "visita", rotulo: "Quero agendar uma visita", titulo: "Agendar visita técnica", prioridade: "baixa", icone: CalendarClock },
  { tipo: "outro", rotulo: "Outro assunto", titulo: "", prioridade: "media", icone: MessageCircleQuestion },
];
