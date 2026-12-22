import type { Metadata } from "next";
import { Suspense } from "react";
import { ExigePerfil } from "@/components/exige-perfil";
import { FilaAtendimento } from "./fila-atendimento";

export const metadata: Metadata = { title: "Fila de atendimento" };

export default function PaginaTecnico() {
  // A fila lê a aba e o chamado do endereço (useSearchParams), por isso o Suspense.
  return (
    <ExigePerfil permitidos={["tecnico", "admin"]}>
      <Suspense>
        <FilaAtendimento />
      </Suspense>
    </ExigePerfil>
  );
}
