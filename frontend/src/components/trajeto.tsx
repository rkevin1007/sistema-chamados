import clsx from "clsx";
import { Check } from "lucide-react";
import type { StatusChamado } from "@/lib/api";
import { ORDEM_STATUS, STATUS } from "@/lib/format";

/**
 * O caminho do chamado em três paradas: Aguardando, Em atendimento e Resolvido.
 * A linha avança quando o status muda, então dá para ver o chamado "andar".
 * O tamanho do texto depende do espaço do trajeto, não da tela (@container).
 */
export function Trajeto({
  status,
  notas,
}: {
  status: StatusChamado;
  /** Texto curto embaixo de cada parada (ex.: quem fez e quando). */
  notas?: Partial<Record<StatusChamado, string>>;
}) {
  const atual = ORDEM_STATUS.indexOf(status);
  const concluido = status === "resolvido";

  return (
    <ol className="@container grid grid-cols-[1fr_1fr_auto]">
      {ORDEM_STATUS.map((s, i) => {
        const feito = i < atual || concluido;
        const agora = i === atual && !concluido;
        return (
          <li key={s} aria-current={agora ? "step" : undefined} className="relative pr-3 last:pr-0">
            {i < ORDEM_STATUS.length - 1 && (
              <span aria-hidden className="absolute top-[11px] right-1 left-8 h-0.5 rounded-full bg-trilho">
                <span
                  className={clsx(
                    "block h-full origin-left rounded-full transition-transform duration-500 ease-saida",
                    concluido ? "bg-sucesso" : "bg-destaque",
                    i < atual ? "scale-x-100" : "scale-x-0",
                  )}
                />
              </span>
            )}
            <span
              aria-hidden
              className={clsx(
                "flex size-6 items-center justify-center rounded-full border-2 transition-colors duration-300",
                feito && (concluido ? "border-sucesso bg-sucesso" : "border-destaque bg-destaque"),
                agora && "border-destaque",
                !feito && !agora && "border-trilho",
              )}
            >
              {feito && (
                <Check className={clsx("size-3.5", concluido ? "text-folha" : "text-white")} strokeWidth={3.5} />
              )}
              {agora && <span className="size-2.5 rounded-full bg-destaque" />}
            </span>
            <span
              className={clsx(
                "mt-2 block text-nota @md:text-corpo",
                feito || agora ? "font-semibold text-texto" : "text-suave",
              )}
            >
              {STATUS[s].rotulo}
            </span>
            {notas?.[s] && <span className="block text-nota text-suave">{notas[s]}</span>}
          </li>
        );
      })}
    </ol>
  );
}
