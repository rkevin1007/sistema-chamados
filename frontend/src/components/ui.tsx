import clsx from "clsx";
import { Check, Loader2, Plug, type LucideIcon } from "lucide-react";
import type { StatusChamado } from "@/lib/api";
import { ORDEM_STATUS, STATUS } from "@/lib/format";

// ---------------------------------------------------------------- Botões

type VarianteBotao = "primario" | "secundario" | "fantasma";

const VARIANTES: Record<VarianteBotao, string> = {
  primario:
    "bg-destaque text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] hover:bg-destaque-forte focus-visible:outline-destaque",
  secundario:
    "border border-linha bg-elevado text-texto-2 hover:bg-hover hover:text-texto focus-visible:outline-destaque",
  fantasma: "text-suave hover:bg-hover hover:text-texto focus-visible:outline-destaque",
};

export function classesBotao(variante: VarianteBotao = "primario", tamanho: "sm" | "md" = "md") {
  return clsx(
    "inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors",
    "focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50",
    tamanho === "sm" ? "h-7 px-2.5 text-xs" : "h-8 px-3 text-[13px]",
    VARIANTES[variante],
  );
}

export function Botao({
  variante = "primario",
  tamanho = "md",
  carregando = false,
  className,
  children,
  disabled,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: VarianteBotao;
  tamanho?: "sm" | "md";
  carregando?: boolean;
}) {
  return (
    <button
      className={clsx(classesBotao(variante, tamanho), className)}
      disabled={disabled || carregando}
      {...props}
    >
      {carregando && <Loader2 className="size-3.5 animate-spin" />}
      {children}
    </button>
  );
}

/** Tecla de atalho: <Tecla>K</Tecla> */
export function Tecla({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={clsx(
        "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded border border-linha bg-fundo/60 px-1 font-mono text-[10px] font-medium text-suave",
        className,
      )}
    >
      {children}
    </kbd>
  );
}

// ---------------------------------------------------------------- Estrutura

/** Barra no topo de cada página: trilha (onde estou) à esquerda e ações à direita. */
export function BarraPagina({
  trilha,
  acoes,
}: {
  trilha: React.ReactNode;
  acoes?: React.ReactNode;
}) {
  return (
    <div className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-3 border-b border-linha bg-painel/85 px-4 backdrop-blur sm:px-6 lg:rounded-t-xl">
      <div className="flex min-w-0 flex-1 items-center gap-2 text-[13px]">{trilha}</div>
      {acoes && <div className="flex shrink-0 items-center gap-2">{acoes}</div>}
    </div>
  );
}

export function Painel({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={clsx("rounded-xl border border-linha bg-elevado/40", className)}>{children}</div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-md bg-trilho", className)} />;
}

export function EstadoVazio({
  icone: Icone,
  titulo,
  descricao,
  acao,
  className,
}: {
  icone: LucideIcon;
  titulo: string;
  descricao?: string;
  acao?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("flex flex-col items-center px-6 py-16 text-center", className)}>
      <div className="flex size-11 items-center justify-center rounded-xl border border-linha bg-elevado shadow-[inset_0_1px_0_rgb(255_255_255/0.04)]">
        <Icone className="size-5 text-suave" strokeWidth={1.75} />
      </div>
      <h3 className="mt-4 text-sm font-medium text-texto">{titulo}</h3>
      {descricao && <p className="mt-1 max-w-sm text-[13px] leading-relaxed text-suave">{descricao}</p>}
      {acao && <div className="mt-5">{acao}</div>}
    </div>
  );
}

export function ErroApi({ mensagem, aoTentar }: { mensagem: string; aoTentar?: () => void }) {
  return (
    <div className="m-4 flex flex-col gap-4 rounded-xl border border-perigo/25 bg-perigo/[0.06] p-5 sm:m-6 sm:flex-row sm:items-center">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-perigo/10">
        <Plug className="size-4 text-perigo" />
      </div>
      <div className="flex-1">
        <p className="text-sm font-medium text-texto">Sem conexão com a API</p>
        <p className="mt-0.5 text-[13px] text-suave">{mensagem}</p>
        <p className="mt-2 text-xs text-suave">
          Na pasta do projeto, rode{" "}
          <code className="rounded border border-linha bg-fundo px-1.5 py-0.5 font-mono text-texto-2">
            uvicorn main:app --reload
          </code>
        </p>
      </div>
      {aoTentar && (
        <Botao variante="secundario" onClick={aoTentar}>
          Tentar novamente
        </Botao>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- Progresso do status

/** Etapas Aguardando → Em atendimento → Resolvido (usado na visão do cliente). */
export function Etapas({ status }: { status: StatusChamado }) {
  const atual = ORDEM_STATUS.indexOf(status);
  return (
    <ol className="grid grid-cols-3 gap-2">
      {ORDEM_STATUS.map((s, i) => {
        const feito = i < atual || status === "resolvido";
        const agora = i === atual && status !== "resolvido";
        return (
          <li key={s}>
            <div
              className={clsx(
                "h-1 rounded-full",
                feito && "bg-destaque",
                agora && "bg-gradient-to-r from-destaque to-destaque/20",
                !feito && !agora && "bg-trilho",
              )}
            />
            <div className="mt-2.5 flex items-center gap-1.5">
              {feito ? (
                <span className="flex size-4 items-center justify-center rounded-full bg-destaque">
                  <Check className="size-2.5 text-white" strokeWidth={3} />
                </span>
              ) : (
                <span
                  className={clsx(
                    "flex size-4 items-center justify-center rounded-full border text-[9px] font-semibold",
                    agora ? "border-destaque text-destaque" : "border-linha text-apagado",
                  )}
                >
                  {i + 1}
                </span>
              )}
              <span
                className={clsx(
                  "text-xs font-medium",
                  feito || agora ? "text-texto" : "text-apagado",
                )}
              >
                {STATUS[s].rotulo}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Mini barra de 3 segmentos para listas. */
export function EtapasMini({ status }: { status: StatusChamado }) {
  const atual = ORDEM_STATUS.indexOf(status);
  return (
    <span className="flex w-14 gap-0.5" aria-label={`Etapa ${atual + 1} de 3`}>
      {ORDEM_STATUS.map((s, i) => (
        <span
          key={s}
          className={clsx(
            "h-1 flex-1 rounded-full",
            i <= atual
              ? status === "resolvido"
                ? "bg-sucesso"
                : "bg-destaque"
              : "bg-trilho",
          )}
        />
      ))}
    </span>
  );
}
