import type { Metadata } from "next";
import { ExigePerfil } from "@/components/exige-perfil";
import { ComAEquipe } from "./com-a-equipe";

export const metadata: Metadata = { title: "Com a equipe" };

export default function PaginaComAEquipe() {
  return (
    <ExigePerfil permitidos={["tecnico", "admin"]}>
      <ComAEquipe />
    </ExigePerfil>
  );
}
