import type { Metadata } from "next";
import { ExigePerfil } from "@/components/exige-perfil";
import { Aguardando } from "./aguardando";

export const metadata: Metadata = { title: "Aguardando" };

export default function PaginaAguardando() {
  return (
    <ExigePerfil permitidos={["tecnico", "admin"]}>
      <Aguardando />
    </ExigePerfil>
  );
}
