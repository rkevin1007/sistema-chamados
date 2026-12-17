import type { Metadata } from "next";
import { ExigePerfil } from "@/components/exige-perfil";
import { TabelaChamados } from "./tabela-chamados";

export const metadata: Metadata = { title: "Todos os chamados" };

export default function PaginaTodosChamados() {
  return (
    <ExigePerfil permitidos={["admin"]}>
      <TabelaChamados />
    </ExigePerfil>
  );
}
