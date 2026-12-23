"use client";

import { Eraser } from "lucide-react";
import { paraArquivo } from "@/lib/imagens";

type Ponto = [x: number, y: number];
export type Tracos = Ponto[][];

const LARGURA = 600;
const ALTURA = 220;
const TINTA = "#1a1b2e";

const caminho = (traco: Ponto[]) =>
  // Um toque sem arrastar vira um pontinho: precisa de dois pontos para aparecer.
  (traco.length === 1 ? [traco[0], [traco[0][0] + 0.1, traco[0][1]]] : traco)
    .map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
    .join("");

/** O desenho em PNG, para enviar à API. */
export function assinaturaEmPng(tracos: Tracos) {
  const quadro = document.createElement("canvas");
  quadro.width = LARGURA * 2;
  quadro.height = ALTURA * 2;
  const pincel = quadro.getContext("2d")!;
  pincel.fillStyle = "#fff";
  pincel.fillRect(0, 0, quadro.width, quadro.height);
  pincel.scale(2, 2);
  Object.assign(pincel, { strokeStyle: TINTA, lineWidth: 3, lineCap: "round", lineJoin: "round" });
  for (const traco of tracos) pincel.stroke(new Path2D(caminho(traco)));
  return paraArquivo(quadro, "image/png");
}

/**
 * Quadro para assinar com o dedo, a caneta ou o mouse.
 * Guarda os traços, e não uma imagem: ao girar o celular, a assinatura continua inteira.
 */
export function Assinatura({ tracos, aoMudar }: { tracos: Tracos; aoMudar: (mudar: (atuais: Tracos) => Tracos) => void }) {
  function ponto(e: React.PointerEvent<SVGSVGElement>): Ponto {
    const caixa = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - caixa.left) / caixa.width) * LARGURA, ((e.clientY - caixa.top) / caixa.height) * ALTURA];
  }

  return (
    // Papel sempre branco, também no modo escuro: é assim que ela sai no documento.
    <div className="relative overflow-hidden rounded-lg border border-borda-campo bg-white">
      <svg
        role="img"
        aria-label={tracos.length ? "Assinatura feita" : "Espaço para assinar"}
        viewBox={`0 0 ${LARGURA} ${ALTURA}`}
        className="block w-full cursor-crosshair touch-none select-none"
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return;
          // Continua recebendo o movimento mesmo se o dedo sair do quadro.
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = ponto(e);
          aoMudar((atuais) => [...atuais, [p]]);
        }}
        onPointerMove={(e) => {
          if (!e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
          const p = ponto(e);
          aoMudar((atuais) => [...atuais.slice(0, -1), [...(atuais.at(-1) ?? []), p]]);
        }}
      >
        <line x1="40" x2={LARGURA - 40} y1={ALTURA - 50} y2={ALTURA - 50} stroke="#c3c5d6" strokeDasharray="4 5" />
        {tracos.map((traco, i) => (
          <path key={i} d={caminho(traco)} fill="none" stroke={TINTA} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        ))}
      </svg>
      {tracos.length === 0 ? (
        <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-nota text-[#5b5e78]">Assine com o dedo</p>
      ) : (
        <button
          type="button"
          onClick={() => aoMudar(() => [])}
          className="absolute top-2 right-2 flex h-10 items-center gap-2 rounded-lg bg-white px-3 font-semibold text-[#4f4bdc] hover:bg-[#e8e7ff]"
        >
          <Eraser className="size-4.5" aria-hidden />
          Limpar
        </button>
      )}
    </div>
  );
}
