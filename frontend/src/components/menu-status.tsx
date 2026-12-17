"use client";

import clsx from "clsx";
import { Check, CheckCircle2, PlayCircle, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import type { Chamado, StatusChamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { ORDEM_STATUS, PROXIMO_PASSO, STATUS } from "@/lib/format";
import { IconeStatus } from "./icones";
import { classesBotao, Tecla } from "./ui";

/**
 * Botão com o status atual que abre uma lista para trocar.
 * A troca acontece na hora, sem botão "Salvar" (e dá para desfazer pelo aviso).
 */
export function MenuStatus({
  chamado,
  comRotulo = false,
  alinhar = "direita",
  className,
}: {
  chamado: Chamado;
  comRotulo?: boolean;
  alinhar?: "direita" | "esquerda";
  className?: string;
}) {
  const { alterarStatus } = useChamados();
  // Posição do menu na tela. Ele é "fixed" para não ser cortado por tabelas com rolagem.
  const [posicao, setPosicao] = useState<{ top: number; left: number } | null>(null);
  const aberto = posicao !== null;

  function escolher(status: StatusChamado) {
    setPosicao(null);
    void alterarStatus(chamado, status);
  }

  function alternar(botao: HTMLElement) {
    if (aberto) return setPosicao(null);
    const r = botao.getBoundingClientRect();
    const largura = 208;
    const altura = 140;
    const abreParaCima = r.bottom + altura + 8 > window.innerHeight;
    setPosicao({
      top: abreParaCima ? r.top - altura - 4 : r.bottom + 4,
      left: Math.max(8, alinhar === "direita" ? r.right - largura : r.left),
    });
  }

  // Com o menu aberto: 1, 2 e 3 escolhem o status; Esc, rolar ou redimensionar fecha.
  useEffect(() => {
    if (!aberto) return;
    const fechar = () => setPosicao(null);
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === "Escape") fechar();
      const indice = Number(e.key) - 1;
      if (ORDEM_STATUS[indice]) {
        e.preventDefault();
        fechar();
        void alterarStatus(chamado, ORDEM_STATUS[indice]);
      }
    }
    window.addEventListener("keydown", aoTeclar);
    window.addEventListener("scroll", fechar, true);
    window.addEventListener("resize", fechar);
    return () => {
      window.removeEventListener("keydown", aoTeclar);
      window.removeEventListener("scroll", fechar, true);
      window.removeEventListener("resize", fechar);
    };
  }, [aberto, chamado, alterarStatus]);

  return (
    <div className={className}>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          alternar(e.currentTarget);
        }}
        aria-haspopup="listbox"
        aria-expanded={aberto}
        title="Mudar status"
        className={clsx(
          "flex items-center gap-2 rounded-md text-[13px] text-texto-2 transition-colors hover:bg-hover",
          comRotulo ? "h-8 w-full px-2" : "p-1.5",
          aberto && "bg-hover",
        )}
      >
        <IconeStatus status={chamado.status} />
        {comRotulo && <span>{STATUS[chamado.status].rotulo}</span>}
      </button>

      {posicao && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setPosicao(null);
            }}
          />
          <div
            role="listbox"
            style={posicao}
            className="animate-surgir fixed z-50 w-52 rounded-lg border border-linha bg-elevado p-1 shadow-2xl shadow-sombra"
          >
            <p className="px-2 pt-1 pb-1.5 text-[11px] font-medium text-apagado">Mudar status</p>
            {ORDEM_STATUS.map((s, i) => (
              <button
                key={s}
                role="option"
                aria-selected={chamado.status === s}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  escolher(s);
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] text-texto-2 hover:bg-hover hover:text-texto"
              >
                <IconeStatus status={s} />
                <span className="flex-1">{STATUS[s].rotulo}</span>
                {chamado.status === s ? (
                  <Check className="size-3.5 text-suave" />
                ) : (
                  <Tecla>{i + 1}</Tecla>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

const ICONE_PASSO = { em_andamento: PlayCircle, resolvido: CheckCircle2, aberto: RotateCcw };

/** Botão com o próximo passo do atendimento: Iniciar → Resolver → Reabrir. */
export function BotaoProximoPasso({
  chamado,
  tamanho = "md",
  curto = false,
  className,
}: {
  chamado: Chamado;
  tamanho?: "sm" | "md";
  /** Texto curto (Iniciar / Resolver / Reabrir): sempre, ou só no celular. */
  curto?: boolean | "celular";
  className?: string;
}) {
  const { alterarStatus } = useChamados();
  const passo = PROXIMO_PASSO[chamado.status];
  const Icone = ICONE_PASSO[passo.status];
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        void alterarStatus(chamado, passo.status);
      }}
      className={clsx(
        classesBotao(passo.status === "aberto" ? "secundario" : "primario", tamanho),
        className,
      )}
    >
      <Icone className="size-3.5" />
      {curto === "celular" ? (
        <>
          <span className="sm:hidden">{passo.curta}</span>
          <span className="max-sm:hidden">{passo.acao}</span>
        </>
      ) : curto ? (
        passo.curta
      ) : (
        passo.acao
      )}
    </button>
  );
}
