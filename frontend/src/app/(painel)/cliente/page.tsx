import type { Metadata } from "next";
import { ExigePerfil } from "@/components/exige-perfil";
import { MeusChamados } from "./meus-chamados";

export const metadata: Metadata = { title: "Meus chamados" };

export default function PaginaCliente() {
  return (
    <ExigePerfil permitidos={["cliente"]}>
      <MeusChamados />
    </ExigePerfil>
  );
}
