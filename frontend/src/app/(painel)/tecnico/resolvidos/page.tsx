import type { Metadata } from "next";
import { ExigePerfil } from "@/components/exige-perfil";
import { Resolvidos } from "./resolvidos";

export const metadata: Metadata = { title: "Resolvidos" };

export default function PaginaResolvidos() {
  return (
    <ExigePerfil permitidos={["tecnico", "admin"]}>
      <Resolvidos />
    </ExigePerfil>
  );
}
