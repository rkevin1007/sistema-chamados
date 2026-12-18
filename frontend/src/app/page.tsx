import { Suspense } from "react";
import { FundoMarca } from "@/components/fundo-marca";
import { FormLogin } from "./form-login";

export default function Inicio() {
  return (
    <FundoMarca>
      <div className="grid items-center gap-12 lg:grid-cols-[1fr_400px]">
        <div className="text-center lg:text-left">
          <p className="inline-flex items-center gap-2 rounded-full border border-destaque/30 bg-destaque/10 px-3 py-1 text-xs font-medium text-destaque">
            <span className="size-1.5 rounded-full bg-destaque" />
            Suporte técnico do provedor
          </p>
          <h1 className="mt-6 bg-gradient-to-b from-texto to-texto/55 bg-clip-text text-4xl leading-[1.1] font-semibold tracking-tight text-transparent sm:text-6xl">
            Do “caiu a internet” ao chamado resolvido.
          </h1>
          <p className="mx-auto mt-5 max-w-lg text-base text-suave lg:mx-0">
            Clientes abrem chamados, técnicos assumem e atendem por prioridade e a gestão acompanha
            tudo com indicadores e histórico de cada atendimento.
          </p>
        </div>

        {/* useSearchParams (?proximo=) precisa de Suspense */}
        <Suspense>
          <FormLogin />
        </Suspense>
      </div>
    </FundoMarca>
  );
}
