import type { Metadata } from "next";
import { ExigePerfil } from "@/components/exige-perfil";
import { FilaAtendimento } from "./fila-atendimento";

export const metadata: Metadata = { title: "Fila de atendimento" };

export default function PaginaTecnico() {
  return (
    <ExigePerfil permitidos={["tecnico", "admin"]}>
      <FilaAtendimento />
    </ExigePerfil>
  );
}
