import type { Metadata } from "next";
import { ExigePerfil } from "@/components/exige-perfil";
import { PainelAdmin } from "./painel-admin";

export const metadata: Metadata = { title: "Painel" };

export default function PaginaAdmin() {
  return (
    <ExigePerfil permitidos={["admin"]}>
      <PainelAdmin />
    </ExigePerfil>
  );
}
