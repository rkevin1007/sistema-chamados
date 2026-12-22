import type { Metadata } from "next";
import { Suspense } from "react";
import { ExigePerfil } from "@/components/exige-perfil";
import { NovaACadaVisita } from "@/components/nova-a-cada-visita";
import { NovoChamado } from "./novo-chamado";

export const metadata: Metadata = { title: "Abrir chamado" };

export default function PaginaNovoChamado() {
  // O motivo pode vir do endereço (?tipo=sem-internet), por isso o Suspense.
  return (
    <ExigePerfil permitidos={["cliente"]}>
      <Suspense>
        <NovaACadaVisita>
          <NovoChamado />
        </NovaACadaVisita>
      </Suspense>
    </ExigePerfil>
  );
}
