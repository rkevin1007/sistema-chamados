"use client";

import clsx from "clsx";
import { Search, X } from "lucide-react";
import type { Prioridade } from "@/lib/api";
import { ORDEM_PRIORIDADE, PRIORIDADE } from "@/lib/format";
import { IconePrioridade } from "./icones";

export function CampoBusca({
  valor,
  aoMudar,
  placeholder = "Filtrar por título…",
}: {
  valor: string;
  aoMudar: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative w-full sm:w-56">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-apagado" />
      <input
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder={placeholder}
        className="h-7 w-full rounded-md border border-linha bg-fundo/50 pr-7 pl-8 text-xs text-texto placeholder:text-apagado focus:border-destaque/60 focus:outline-none"
      />
      {valor && (
        <button
          onClick={() => aoMudar("")}
          className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-0.5 text-apagado hover:text-texto"
          aria-label="Limpar filtro"
        >
          <X className="size-3" />
        </button>
      )}
    </div>
  );
}

/** Chips de prioridade. Clicar de novo no chip ativo remove o filtro. */
export function FiltroPrioridade({
  valor,
  aoMudar,
}: {
  valor: Prioridade | "todas";
  aoMudar: (v: Prioridade | "todas") => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {ORDEM_PRIORIDADE.map((p) => (
        <button
          key={p}
          onClick={() => aoMudar(valor === p ? "todas" : p)}
          aria-pressed={valor === p}
          className={clsx(
            "inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs transition",
            valor === p
              ? "border-destaque/50 bg-destaque/10 text-texto"
              : "border-linha text-suave hover:bg-hover hover:text-texto-2",
          )}
        >
          <IconePrioridade prioridade={p} className="size-3" />
          {PRIORIDADE[p].rotulo}
        </button>
      ))}
    </div>
  );
}
