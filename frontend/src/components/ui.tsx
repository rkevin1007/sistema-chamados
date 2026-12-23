import clsx from "clsx";
import { Loader2, Unplug, type LucideIcon } from "lucide-react";

// ---------------------------------------------------------------- Botões

type VarianteBotao = "primario" | "secundario" | "fantasma" | "perigo";
type TamanhoBotao = "sm" | "md" | "lg";

const VARIANTES: Record<VarianteBotao, string> = {
  primario: "bg-destaque text-white hover:bg-destaque-forte",
  secundario: "border border-borda-campo/60 bg-folha text-texto hover:bg-hover",
  fantasma: "text-texto-2 hover:bg-hover hover:text-texto",
  /** Só na confirmação do que não tem volta: excluir, cancelar. */
  perigo: "bg-perigo text-folha hover:opacity-90",
};

const TAMANHOS: Record<TamanhoBotao, string> = {
  sm: "h-9 px-3 text-nota pointer-coarse:h-10",
  md: "h-10 px-4 text-corpo",
  lg: "h-12 px-5 text-corpo",
};

export function classesBotao(variante: VarianteBotao = "primario", tamanho: TamanhoBotao = "md") {
  return clsx(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap select-none",
    "transition-[background-color,transform] duration-150 ease-saida active:scale-[0.97]",
    "disabled:pointer-events-none disabled:opacity-50",
    TAMANHOS[tamanho],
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
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: VarianteBotao;
  tamanho?: TamanhoBotao;
  carregando?: boolean;
}) {
  return (
    <button
      type={type}
      className={clsx(classesBotao(variante, tamanho), className)}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      {...props}
    >
      {carregando && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

/** Tecla de atalho: <Tecla>K</Tecla>. Some em telas de toque, que não têm teclado. */
export function Tecla({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <kbd
      className={clsx(
        "inline-flex h-5 min-w-5 items-center justify-center rounded border px-1 font-sans text-[0.75rem] font-semibold pointer-coarse:hidden",
        className ?? "border-linha text-suave",
      )}
    >
      {children}
    </kbd>
  );
}

/**
 * Aparência dos campos de texto e listas de escolha.
 * Em tela de toque a letra tem 16 px: com menos que isso, o iPhone dá zoom na página ao tocar no campo.
 */
export const classeCampo =
  "h-11 w-full rounded-lg border border-borda-campo bg-folha px-3 text-corpo text-texto transition-colors pointer-coarse:text-[1rem] hover:border-suave focus:border-ligacao focus:outline-2 focus:outline-offset-0 focus:outline-ligacao/30 aria-invalid:border-perigo";

/** Chave de ligar e desligar, com o texto à esquerda. */
export function Interruptor({
  ligado,
  rotulo,
  aoMudar,
  children,
}: {
  ligado: boolean;
  rotulo: string;
  aoMudar: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={rotulo}
      onClick={aoMudar}
      className="flex h-11 w-full items-center justify-between gap-2.5 rounded-lg text-nota font-semibold whitespace-nowrap"
    >
      <span className={clsx(!ligado && "text-suave")}>{children}</span>
      <span
        className={clsx(
          "h-6 w-10 shrink-0 rounded-full p-0.5 transition-colors duration-200",
          ligado ? "bg-destaque" : "bg-borda-campo",
        )}
      >
        <span
          className={clsx(
            "block size-5 rounded-full bg-white transition-transform duration-200 ease-saida",
            ligado && "translate-x-4",
          )}
        />
      </span>
    </button>
  );
}

// ---------------------------------------------------------------- Estrutura

/**
 * Área de conteúdo das páginas. A moldura é igual em todas e fica no centro das telas largas;
 * `className` muda só a largura do conteúdo, então o título não pula de lugar ao trocar de página.
 */
export function Pagina({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[92rem] px-4 py-6 sm:px-8 lg:px-10 lg:py-9 print:max-w-none print:p-0">
      <div className={clsx("max-w-6xl", className)}>{children}</div>
    </div>
  );
}

/** Título da página, uma frase que explica o que há nela e as ações principais. */
export function CabecalhoPagina({
  titulo,
  descricao,
  acoes,
}: {
  titulo: React.ReactNode;
  descricao?: React.ReactNode;
  acoes?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end gap-x-6 gap-y-4">
      <div className="min-w-0 flex-1 basis-72">
        <h1 className="text-titulo font-bold tracking-tight">{titulo}</h1>
        {descricao && <p className="mt-1.5 max-w-[65ch] text-suave">{descricao}</p>}
      </div>
      {acoes && <div className="flex shrink-0 items-center gap-2">{acoes}</div>}
    </header>
  );
}

/** Superfície clara onde o conteúdo é lido. */
export function Folha({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={clsx("rounded-2xl bg-folha", className)}>{children}</div>;
}

export type Aba<T extends string> = { valor: T; rotulo: string; total?: number };

/** Deixa a aba escolhida à vista quando a fila é mais larga que a tela. */
function mostrarAba(aba: HTMLButtonElement | null) {
  const fila = aba?.parentElement;
  if (fila) fila.scrollLeft = aba.offsetLeft - (fila.clientWidth - aba.offsetWidth) / 2;
}

/** Abas com contador. */
export function Abas<T extends string>({
  abas,
  ativa,
  aoMudar,
  rotulo,
}: {
  abas: Aba<T>[];
  ativa: T;
  aoMudar: (valor: T) => void;
  rotulo: string;
}) {
  return (
    <div role="group" aria-label={rotulo} className="relative -mx-1 flex gap-1 overflow-x-auto p-1 pointer-coarse:[scrollbar-width:none]">
      {abas.map((aba) => {
        const selecionada = aba.valor === ativa;
        return (
          <button
            key={aba.valor}
            ref={selecionada ? mostrarAba : undefined}
            type="button"
            aria-pressed={selecionada}
            onClick={() => aoMudar(aba.valor)}
            className={clsx(
              "flex h-10 shrink-0 items-center gap-2 rounded-lg px-3.5 font-semibold whitespace-nowrap transition-colors",
              selecionada ? "bg-texto text-folha" : "text-texto-2 hover:bg-hover",
            )}
          >
            {aba.rotulo}
            {aba.total !== undefined && (
              <span className={clsx("tabular-nums", selecionada ? "opacity-75" : "text-suave")}>{aba.total}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx("animate-pulse rounded-lg bg-trilho/60", className)} />;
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
    <div className={clsx("flex flex-col items-center px-6 py-14 text-center", className)}>
      <Icone className="size-8 text-suave" strokeWidth={1.5} aria-hidden />
      <h2 className="mt-4 text-sub font-semibold">{titulo}</h2>
      {descricao && <p className="mt-1.5 max-w-[46ch] text-suave">{descricao}</p>}
      {acao && <div className="mt-6">{acao}</div>}
    </div>
  );
}

export function ErroApi({ mensagem, aoTentar }: { mensagem: string; aoTentar?: () => void }) {
  return (
    <div role="alert" className="flex flex-col gap-4 rounded-2xl bg-perigo-tinta p-5 sm:flex-row sm:items-center">
      <Unplug className="size-6 shrink-0 text-perigo" aria-hidden />
      <div className="flex-1">
        <p className="font-semibold">Não conseguimos carregar as informações</p>
        <p className="mt-0.5 text-texto-2">{mensagem}</p>
      </div>
      {aoTentar && (
        <Botao variante="secundario" onClick={aoTentar}>
          Tentar de novo
        </Botao>
      )}
    </div>
  );
}

/** Mensagem de erro de formulário. */
export function ErroFormulario({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-lg bg-perigo-tinta px-3.5 py-2.5 font-medium text-perigo">
      {children}
    </p>
  );
}
