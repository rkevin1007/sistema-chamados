import type { Metadata } from "next";
import { Suspense } from "react";
import { ExigePerfil } from "@/components/exige-perfil";
import { TabelaChamados } from "./tabela-chamados";

export const metadata: Metadata = { title: "Todos os chamados" };

export default function PaginaTodosChamados() {
  // Os filtros podem vir do endereço (?status=aberto&prioridade=alta), por isso o Suspense.
  return (
    <ExigePerfil permitidos={["admin"]}>
      <Suspense>
        <TabelaChamados />
      </Suspense>
    </ExigePerfil>
  );
}
