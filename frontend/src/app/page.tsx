import { BotaoTema } from "@/components/botao-tema";
import { Logo } from "@/components/logo";
import { EscolherPerfil } from "./escolher-perfil";

export default function Inicio() {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      {/* Fundo: brilho suave + grade que some nas bordas */}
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
        <span className="ml-auto rounded-full border border-linha bg-elevado/60 px-3 py-1 text-xs text-suave backdrop-blur">
          Demonstração · sem senha
        </span>
        <BotaoTema className="ml-2" />
      </header>

      <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 pb-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-destaque/30 bg-destaque/10 px-3 py-1 text-xs font-medium text-destaque">
            <span className="size-1.5 rounded-full bg-destaque" />
            Suporte técnico do provedor
          </p>
          <h1 className="mt-6 bg-gradient-to-b from-texto to-texto/55 bg-clip-text text-4xl leading-[1.1] font-semibold tracking-tight text-transparent sm:text-6xl">
            Do “caiu a internet” ao chamado resolvido.
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-base text-suave">
            Clientes abrem chamados, técnicos atendem por prioridade e a gestão acompanha tudo em
            tempo real.
          </p>
        </div>

        <EscolherPerfil />
      </main>
    </div>
  );
}
