import clsx from "clsx";
import type { Prioridade, StatusChamado } from "@/lib/api";
import { PRIORIDADE, STATUS } from "@/lib/format";

/** Ícone de status: círculo vazio (aguardando), meio cheio (em atendimento), cheio com check (resolvido). */
export function IconeStatus({
  status,
  className = "size-3.5",
}: {
  status: StatusChamado;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 14 14"
      className={clsx("shrink-0", STATUS[status].cor, className)}
      aria-label={STATUS[status].rotulo}
      role="img"
    >
      {status === "resolvido" ? (
        <>
          <circle cx="7" cy="7" r="7" fill="currentColor" />
          <path
            d="M4.2 7.2 6.1 9l3.7-3.9"
            fill="none"
            stroke="var(--color-fundo)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : (
        <>
          <circle cx="7" cy="7" r="6" fill="none" stroke="currentColor" strokeWidth="1.5" />
          {status === "em_andamento" && <path d="M7 3.5a3.5 3.5 0 0 1 0 7Z" fill="currentColor" />}
        </>
      )}
    </svg>
  );
}

/** Ícone de prioridade: barras de sinal (baixa e média) e alerta laranja (alta). */
export function IconePrioridade({
  prioridade,
  className = "size-3.5",
}: {
  prioridade: Prioridade;
  className?: string;
}) {
  const { peso, cor, rotulo } = PRIORIDADE[prioridade];
  return (
    <svg
      viewBox="0 0 14 14"
      className={clsx("shrink-0", cor, className)}
      aria-label={`Prioridade ${rotulo.toLowerCase()}`}
      role="img"
    >
      {prioridade === "alta" ? (
        <>
          <rect x="0.5" y="0.5" width="13" height="13" rx="3" fill="currentColor" />
          <path d="M7 3.5v4.2" stroke="var(--color-fundo)" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="7" cy="10.2" r="1" fill="var(--color-fundo)" />
        </>
      ) : (
        [0, 1, 2].map((i) => (
          <rect
            key={i}
            x={1 + i * 4.5}
            y={10 - i * 3}
            width="3"
            height={3 + i * 3}
            rx="0.8"
            fill="currentColor"
            opacity={i < peso ? 1 : 0.25}
          />
        ))
      )}
    </svg>
  );
}
