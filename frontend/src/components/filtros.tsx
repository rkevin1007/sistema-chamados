"use client";

import clsx from "clsx";
import { ChevronDown, Search, X } from "lucide-react";
import type { Prioridade } from "@/lib/api";
import { ORDEM_PRIORIDADE, PRIORIDADE } from "@/lib/format";
import { classeCampo } from "./ui";

export function CampoBusca({
  valor,
  aoMudar,
  placeholder,
  className,
}: {
  valor: string;
  aoMudar: (v: string) => void;
  placeholder: string;
  className?: string;
}) {
  return (
    <div className={clsx("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-suave" aria-hidden />
      <input
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={clsx(classeCampo, "h-10! pr-10 pl-9")}
      />
      {valor && (
        <button
          type="button"
          onClick={() => aoMudar("")}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-suave hover:text-texto"
          aria-label="Limpar busca"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

/** Lista de escolha do navegador, com a aparência dos outros campos. */
export function Escolha<T extends string>({
  valor,
  aoMudar,
  opcoes,
  rotulo,
  className,
}: {
  valor: T;
  aoMudar: (v: T) => void;
  opcoes: { valor: T; rotulo: string }[];
  rotulo: string;
  className?: string;
}) {
  return (
    <div className={clsx("relative", className)}>
      <select
        value={valor}
        onChange={(e) => aoMudar(e.target.value as T)}
        aria-label={rotulo}
        className={clsx(classeCampo, "h-10! cursor-pointer appearance-none pr-9")}
      >
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-suave" aria-hidden />
    </div>
  );
}

const OPCOES_PRIORIDADE = [
  { valor: "todas" as const, rotulo: "Todas as prioridades" },
  ...ORDEM_PRIORIDADE.map((p) => ({ valor: p, rotulo: `Prioridade ${PRIORIDADE[p].rotulo.toLowerCase()}` })),
];

export function FiltroPrioridade({
  valor,
  aoMudar,
  className,
}: {
  valor: Prioridade | "todas";
  aoMudar: (v: Prioridade | "todas") => void;
  className?: string;
}) {
  return (
    <Escolha valor={valor} aoMudar={aoMudar} opcoes={OPCOES_PRIORIDADE} rotulo="Prioridade" className={className} />
  );
}
