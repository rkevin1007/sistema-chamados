import { ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { ICONE_CATEGORIA } from "@/components/icones";
import type { Categoria, Prioridade } from "@/lib/api";

export type Problema = {
  /** Fica salva no chamado e vai no endereço: /cliente/novo?tipo=sem_internet */
  categoria: Categoria;
  rotulo: string;
  /** Ajuda o cliente a se reconhecer na opção certa. */
  exemplo: string;
  /** Título já preenchido no formulário (o cliente pode mudar). */
  titulo: string;
  prioridade: Prioridade;
  /** O que tentar antes de esperar por um técnico. */
  dica?: string;
};

const REINICIE = "Desligue o roteador da tomada, espere 30 segundos e ligue de novo. Muitas vezes isso já resolve.";

/** Os motivos mais comuns. Escolher um já preenche o título e a urgência. */
export const PROBLEMAS: Problema[] = [
  {
    categoria: "sem_internet",
    rotulo: "Estou sem internet",
    exemplo: "Nada abre, em nenhum aparelho.",
    titulo: "Estou sem internet",
    prioridade: "alta",
    dica: REINICIE,
  },
  {
    categoria: "internet_lenta",
    rotulo: "A internet está lenta",
    exemplo: "Funciona, mas demora ou cai toda hora.",
    titulo: "Internet lenta",
    prioridade: "media",
    dica: REINICIE,
  },
  {
    categoria: "configuracao",
    rotulo: "Preciso de ajuda para configurar",
    exemplo: "Senha do Wi-Fi, repetidor ou aparelho novo.",
    titulo: "Ajuda para configurar",
    prioridade: "baixa",
  },
  {
    categoria: "visita",
    rotulo: "Quero agendar uma visita",
    exemplo: "Instalação, troca de lugar ou conserto em casa.",
    titulo: "Agendar visita técnica",
    prioridade: "baixa",
  },
  {
    categoria: "outro",
    rotulo: "Outro assunto",
    exemplo: "Dúvidas e outros pedidos.",
    titulo: "",
    prioridade: "media",
  },
];

/** O ícone do motivo no mesmo quadrado dos cartões de chamado. */
export function IconeMotivo({ categoria }: { categoria: Categoria }) {
  const Icone: LucideIcon = ICONE_CATEGORIA[categoria];
  return (
    <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tinta text-ligacao">
      <Icone className="size-5" />
    </span>
  );
}

/** Um cartão por motivo. Escolher leva ao formulário já com esse motivo. */
export function EscolherMotivo() {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,21rem),1fr))] gap-4">
      {PROBLEMAS.map((p) => (
        <li key={p.categoria}>
          <Link
            href={`/cliente/novo?tipo=${p.categoria}`}
            className="flex h-full items-center gap-4 rounded-2xl bg-folha p-5 transition-shadow hover:shadow-[0_12px_32px_-12px_var(--sombra)] dark:hover:bg-hover"
          >
            <IconeMotivo categoria={p.categoria} />
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{p.rotulo}</span>
              <span className="mt-0.5 block text-suave">{p.exemplo}</span>
            </span>
            <ChevronRight className="size-4.5 shrink-0 text-suave" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
