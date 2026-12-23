import { Check } from "lucide-react";
import { BotaoTema } from "./botao-tema";
import { Logo } from "./logo";

/**
 * Telas públicas (login e cadastro): o azul conta o que o sistema faz,
 * a parte clara é onde a pessoa age. No celular, o azul vira um topo curto.
 */
export function Entrada({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-[1.15fr_1fr] lg:grid-rows-1">
      <div className="sobre-azul flex flex-col bg-barra px-5 pt-4 pb-7 text-white sm:px-10 lg:px-14 lg:py-9 xl:px-20">
        <div className="flex items-center justify-between">
          <Logo grande />
          <BotaoTema className="-mr-2" />
        </div>
        <div className="mt-6 flex flex-1 flex-col justify-center lg:mt-0">
          <p className="max-w-[19ch] text-[1.75rem] leading-[1.08] font-bold tracking-tight text-balance sm:text-4xl lg:text-[3.25rem]">
            Do “caiu a internet” ao chamado resolvido.
          </p>
          <Exemplo />
        </div>
      </div>
      <main className="flex flex-col justify-center px-5 py-9 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}

const PARADAS = [
  { titulo: "O cliente abre o chamado", texto: "“Estou sem internet desde cedo.”" },
  { titulo: "Um técnico assume", texto: "Os casos urgentes vêm primeiro na fila." },
  { titulo: "O chamado é resolvido", texto: "Cada etapa fica registrada, com nome e horário." },
];

/** Como funciona, no mesmo desenho de trajeto que aparece dentro do sistema. */
function Exemplo() {
  return (
    <ol aria-label="Como funciona" className="mt-12 max-w-md space-y-8 max-lg:hidden">
      {PARADAS.map(({ titulo, texto }, i) => (
        <li key={titulo} className="relative flex gap-5">
          {i < PARADAS.length - 1 && (
            <span
              aria-hidden
              style={{ animationDelay: `${0.15 + i * 0.4}s` }}
              className="trajeto-entrada absolute top-9 -bottom-7 left-[0.9375rem] w-0.5 rounded-full bg-white/45"
            />
          )}
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-[#3f3bc6]">
            <Check className="size-4.5" strokeWidth={3} aria-hidden />
          </span>
          <span>
            <span className="block text-sub font-bold">{titulo}</span>
            <span className="block text-[1rem] text-barra-suave">{texto}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
