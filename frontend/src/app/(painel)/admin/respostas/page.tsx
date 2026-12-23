import type { Metadata } from "next";
import { ExigePerfil } from "@/components/exige-perfil";
import { GestaoRespostas } from "./gestao-respostas";

export const metadata: Metadata = { title: "Respostas prontas" };

export default function PaginaRespostas() {
  return (
    <ExigePerfil permitidos={["admin"]}>
      <GestaoRespostas />
    </ExigePerfil>
  );
}
