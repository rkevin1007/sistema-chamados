"use client";

import clsx from "clsx";
import { Moon, Sun } from "lucide-react";
import { alternarTema, definirTema, useTema } from "@/lib/tema";

/** Botão que alterna entre modo claro e escuro. */
export function BotaoTema({ className }: { className?: string }) {
  const tema = useTema();
  const rotulo = tema === "escuro" ? "Mudar para modo claro" : "Mudar para modo escuro";
  return (
    <button
      onClick={alternarTema}
      title={rotulo}
      aria-label={rotulo}
      className={clsx(
        "flex size-8 items-center justify-center rounded-md text-suave transition-colors hover:bg-hover hover:text-texto",
        className,
      )}
    >
      {tema === undefined ? (
        <span className="size-4" />
      ) : tema === "escuro" ? (
        <Sun className="size-4" />
      ) : (
        <Moon className="size-4" />
      )}
    </button>
  );
}

/** Seletor "Claro | Escuro" com texto, para ficar visível no menu lateral. */
export function SeletorTema({ className }: { className?: string }) {
  const tema = useTema();
  const opcoes = [
    { valor: "claro" as const, rotulo: "Claro", icone: Sun },
    { valor: "escuro" as const, rotulo: "Escuro", icone: Moon },
  ];
  return (
    <div className={className}>
      <p className="mb-1.5 px-1 text-[11px] font-medium tracking-wide text-apagado uppercase">Aparência</p>
      <div role="radiogroup" aria-label="Tema" className="grid grid-cols-2 gap-1 rounded-lg border border-linha bg-fundo p-1">
        {opcoes.map(({ valor, rotulo, icone: Icone }) => {
          const ativo = tema === valor;
          return (
            <button
              key={valor}
              role="radio"
              aria-checked={ativo}
              onClick={() => definirTema(valor)}
              className={clsx(
                "flex h-7 items-center justify-center gap-1.5 rounded-md text-xs font-medium transition-colors",
                ativo
                  ? "bg-elevado text-texto shadow-sm shadow-sombra ring-1 ring-linha"
                  : "text-suave hover:text-texto",
              )}
            >
              <Icone className={clsx("size-3.5", ativo && "text-destaque")} />
              {rotulo}
            </button>
          );
        })}
      </div>
    </div>
  );
}
