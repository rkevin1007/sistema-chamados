import type { Metadata } from "next";
import { ExigePerfil } from "@/components/exige-perfil";
import { NovaACadaVisita } from "@/components/nova-a-cada-visita";
import { MinhaConta } from "./minha-conta";

export const metadata: Metadata = { title: "Sua conta" };

export default function PaginaConta() {
  return (
    <ExigePerfil permitidos={["cliente", "tecnico", "admin"]}>
      <NovaACadaVisita>
        <MinhaConta />
      </NovaACadaVisita>
    </ExigePerfil>
  );
}
