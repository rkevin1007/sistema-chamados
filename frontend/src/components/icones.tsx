import clsx from "clsx";
import { CalendarClock, Gauge, MessageCircleQuestion, SlidersHorizontal, Star, WifiOff, type LucideIcon } from "lucide-react";
import type { Categoria, Prioridade, StatusChamado } from "@/lib/api";
import { PRIORIDADE, STATUS } from "@/lib/format";

/** Desenho de cada motivo: o mesmo que o cliente vê ao abrir o chamado. */
export const ICONE_CATEGORIA: Record<Categoria, LucideIcon> = {
  sem_internet: WifiOff,
  internet_lenta: Gauge,
  configuracao: SlidersHorizontal,
  visita: CalendarClock,
  outro: MessageCircleQuestion,
};

/** Ícone de status: círculo vazio (aguardando), meio cheio (em atendimento), cheio com check (resolvido). */
export function IconeStatus({
  status,
  className = "size-3.5",
  decorativo = false,
}: {
  status: StatusChamado;
  className?: string;
  /** Já existe um texto ao lado: o leitor de tela ignora o desenho. */
  decorativo?: boolean;
}) {
  return (
    <svg
      viewBox="0 0 14 14"
      className={clsx("shrink-0", STATUS[status].cor, className)}
      {...(decorativo ? { "aria-hidden": true } : { role: "img", "aria-label": STATUS[status].rotulo })}
    >
      {status === "resolvido" ? (
        <>
          <circle cx="7" cy="7" r="7" fill="currentColor" />
          <path
            d="M4.2 7.2 6.1 9l3.7-3.9"
            fill="none"
            stroke="var(--color-folha)"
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
  decorativo = false,
}: {
  prioridade: Prioridade;
  className?: string;
  decorativo?: boolean;
}) {
  const { peso, cor, rotulo } = PRIORIDADE[prioridade];
  return (
    <svg
      viewBox="0 0 14 14"
      className={clsx("shrink-0", cor, className)}
      {...(decorativo
        ? { "aria-hidden": true }
        : { role: "img", "aria-label": `Prioridade ${rotulo.toLowerCase()}` })}
    >
      {prioridade === "alta" ? (
        <>
          <rect x="0.5" y="0.5" width="13" height="13" rx="3" fill="currentColor" />
          <path d="M7 3.5v4.2" stroke="var(--color-folha)" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="7" cy="10.2" r="1" fill="var(--color-folha)" />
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

/** Avaliação do cliente em estrelas cheias e vazias. */
export function Estrelas({ nota, className }: { nota: number; className?: string }) {
  return (
    <span role="img" aria-label={`Nota ${nota} de 5`} className={clsx("flex gap-0.5", className)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={clsx("size-5", n <= nota ? "fill-current text-ligacao" : "text-borda-campo")} strokeWidth={1.6} />
      ))}
    </span>
  );
}

/** Status escrito, com ícone e cor. */
export function EtiquetaStatus({ status, className }: { status: StatusChamado; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-nota font-semibold whitespace-nowrap",
        STATUS[status].tinta,
        className,
      )}
    >
      <IconeStatus status={status} decorativo />
      {STATUS[status].rotulo}
    </span>
  );
}

/** Prioridade escrita. Só a alta ganha cor de fundo: é a única que precisa chamar atenção. */
export function EtiquetaPrioridade({
  prioridade,
  curta = false,
  className,
}: {
  prioridade: Prioridade;
  /** Só "Alta", para colunas que já se chamam Prioridade. */
  curta?: boolean;
  className?: string;
}) {
  const alta = prioridade === "alta";
  return (
    <span
      className={clsx(
        "inline-flex h-7 shrink-0 items-center gap-1.5 text-nota font-semibold whitespace-nowrap",
        alta ? "rounded-md bg-alerta-tinta px-2 text-alerta" : "text-texto-2",
        className,
      )}
    >
      <IconePrioridade prioridade={prioridade} decorativo />
      {curta ? PRIORIDADE[prioridade].rotulo : `Prioridade ${PRIORIDADE[prioridade].rotulo.toLowerCase()}`}
    </span>
  );
}
