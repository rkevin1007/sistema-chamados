"use client";

import clsx from "clsx";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/**
 * Janela sobre a tela, feita com o <dialog> do navegador: ele já prende o foco
 * dentro dela, fecha com Esc e devolve o foco para o botão que a abriu.
 * Marque com data-foco o campo que deve receber o cursor ao abrir.
 */
export function Janela({
  titulo,
  aoFechar,
  rapida = false,
  className,
  children,
}: {
  titulo: string;
  aoFechar: () => void;
  /** Aberta pelo teclado (busca): sem título visível e sem animação. */
  rapida?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const janela = ref.current;
    if (!janela) return;
    janela.showModal();
    janela.querySelector<HTMLElement>("[data-foco]")?.focus();
    return () => janela.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault();
        aoFechar();
      }}
      // Clique no próprio <dialog> (e não no conteúdo) é clique fora da janela.
      onClick={(e) => e.target === e.currentTarget && aoFechar()}
      className={clsx(
        rapida ? "janela-rapida mt-[12dvh]" : "janela my-auto",
        "mx-auto max-h-[88dvh] w-[calc(100%-2rem)] rounded-2xl bg-folha text-texto shadow-[0_24px_60px_-12px_var(--sombra)]",
        className,
      )}
    >
      {rapida ? (
        children
      ) : (
        <div className="p-5 sm:p-6">
          {/* O título e o botão de fechar continuam à vista quando a janela rola. */}
          <div className="sticky top-0 z-10 -mx-5 -mt-5 mb-2 flex items-center justify-between gap-4 bg-folha px-5 pt-5 pb-3 sm:-mx-6 sm:-mt-6 sm:px-6 sm:pt-6">
            <h2 className="text-sub font-bold">{titulo}</h2>
            <button
              type="button"
              onClick={aoFechar}
              aria-label="Fechar"
              className="-mr-2 flex size-10 items-center justify-center rounded-lg text-suave hover:bg-hover hover:text-texto"
            >
              <X className="size-5" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
