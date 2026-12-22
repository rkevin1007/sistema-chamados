import { CalendarClock, Gauge, MessageCircleQuestion, SlidersHorizontal, WifiOff, type LucideIcon } from "lucide-react";
import type { Categoria, Prioridade } from "@/lib/api";

export type Problema = {
  /** Fica salva no chamado e vai no endereço: /cliente/novo?tipo=sem_internet */
  categoria: Categoria;
  rotulo: string;
  /** Título já preenchido no formulário (o cliente pode mudar). */
  titulo: string;
  prioridade: Prioridade;
  icone: LucideIcon;
};

/** Os motivos mais comuns. Escolher um já preenche o título e a urgência. */
export const PROBLEMAS: Problema[] = [
  { categoria: "sem_internet", rotulo: "Estou sem internet", titulo: "Estou sem internet", prioridade: "alta", icone: WifiOff },
  { categoria: "internet_lenta", rotulo: "A internet está lenta", titulo: "Internet lenta", prioridade: "media", icone: Gauge },
  { categoria: "configuracao", rotulo: "Preciso de ajuda para configurar", titulo: "Ajuda para configurar", prioridade: "baixa", icone: SlidersHorizontal },
  { categoria: "visita", rotulo: "Quero agendar uma visita", titulo: "Agendar visita técnica", prioridade: "baixa", icone: CalendarClock },
  { categoria: "outro", rotulo: "Outro assunto", titulo: "", prioridade: "media", icone: MessageCircleQuestion },
];
