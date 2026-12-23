import { Suspense } from "react";
import { Entrada } from "@/components/entrada";
import { NovaACadaVisita } from "@/components/nova-a-cada-visita";
import { FormLogin } from "./form-login";

export default function Inicio() {
  return (
    <Entrada>
      {/* useSearchParams (?proximo=) precisa de Suspense */}
      <Suspense>
        <NovaACadaVisita>
          <FormLogin />
        </NovaACadaVisita>
      </Suspense>
    </Entrada>
  );
}
