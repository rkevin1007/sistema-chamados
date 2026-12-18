import { BotaoTema } from "./botao-tema";
import { Logo } from "./logo";

/** Fundo das telas públicas (login e cadastro): brilho suave + grade que some nas bordas. */
export function FundoMarca({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-64 left-1/2 h-[36rem] w-[60rem] -translate-x-1/2 rounded-full bg-destaque/12 blur-[120px] dark:bg-destaque/20"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black_20%,transparent_70%)]"
        style={{
          backgroundImage:
            "linear-gradient(to right, var(--grade) 1px, transparent 1px), linear-gradient(to bottom, var(--grade) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <header className="relative mx-auto flex w-full max-w-5xl items-center px-6 py-6">
        <Logo grande />
        <BotaoTema className="ml-auto" />
      </header>
      <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 pb-16">
        {children}
      </main>
    </div>
  );
}

export const classeCampo =
  "h-10 w-full rounded-lg border border-linha bg-elevado/60 px-3 text-sm text-texto placeholder:text-apagado focus:border-destaque/60 focus:ring-2 focus:ring-destaque/15 focus:outline-none";
