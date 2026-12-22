import type { LucideIcon } from "lucide-react";
import { ICONE_CATEGORIA } from "@/components/icones";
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
  { categoria: "sem_internet", rotulo: "Estou sem internet", titulo: "Estou sem internet", prioridade: "alta", icone: ICONE_CATEGORIA.sem_internet },
  { categoria: "internet_lenta", rotulo: "A internet está lenta", titulo: "Internet lenta", prioridade: "media", icone: ICONE_CATEGORIA.internet_lenta },
  { categoria: "configuracao", rotulo: "Preciso de ajuda para configurar", titulo: "Ajuda para configurar", prioridade: "baixa", icone: ICONE_CATEGORIA.configuracao },
  { categoria: "visita", rotulo: "Quero agendar uma visita", titulo: "Agendar visita técnica", prioridade: "baixa", icone: ICONE_CATEGORIA.visita },
  { categoria: "outro", rotulo: "Outro assunto", titulo: "", prioridade: "media", icone: ICONE_CATEGORIA.outro },
];
