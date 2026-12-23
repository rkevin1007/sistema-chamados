"use client";

import clsx from "clsx";
import { Moon, Sun } from "lucide-react";
import { alternarTema, definirTema, useTema } from "@/lib/tema";

/** Botão que alterna entre modo claro e escuro. Fica sempre sobre o azul. */
export function BotaoTema({ className }: { className?: string }) {
  const tema = useTema();
  const rotulo = tema === "escuro" ? "Mudar para modo claro" : "Mudar para modo escuro";
  return (
    <button
      type="button"
      onClick={alternarTema}
      title={rotulo}
      aria-label={rotulo}
      className={clsx(
        "flex size-11 items-center justify-center rounded-lg text-barra-suave transition-colors hover:bg-barra-hover hover:text-white",
        className,
      )}
    >
      {tema === undefined ? null : tema === "escuro" ? <Sun className="size-5" /> : <Moon className="size-5" />}
    </button>
  );
}

const OPCOES = [
  { valor: "claro" as const, rotulo: "Claro", icone: Sun },
  { valor: "escuro" as const, rotulo: "Escuro", icone: Moon },
];

/** Seletor "Claro | Escuro" com texto, visível no menu lateral e na janela da conta. */
export function SeletorTema({ sobreAzul = false }: { sobreAzul?: boolean }) {
  const tema = useTema();
  return (
    <div
      role="group"
      aria-label="Aparência"
      className={clsx("grid grid-cols-2 gap-1 rounded-lg p-1", sobreAzul ? "bg-barra-campo" : "bg-hover")}
    >
      {OPCOES.map(({ valor, rotulo, icone: Icone }) => {
        const ativo = tema === valor;
        return (
          <button
            key={valor}
            type="button"
            aria-pressed={ativo}
            onClick={() => definirTema(valor)}
            className={clsx(
              "flex h-9 pointer-coarse:h-10 items-center justify-center gap-2 rounded-md text-nota font-semibold transition-colors",
              sobreAzul
                ? ativo
                  ? "bg-barra-hover text-white"
                  : "text-barra-suave hover:text-white"
                : ativo
                  ? "bg-folha text-texto"
                  : "text-suave hover:text-texto",
            )}
          >
            <Icone className="size-4" aria-hidden />
            {rotulo}
          </button>
        );
      })}
    </div>
  );
}
