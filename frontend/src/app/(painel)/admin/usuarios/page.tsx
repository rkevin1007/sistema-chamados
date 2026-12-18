import type { Metadata } from "next";
import { ExigePerfil } from "@/components/exige-perfil";
import { GestaoUsuarios } from "./gestao-usuarios";

export const metadata: Metadata = { title: "Usuários" };

export default function PaginaUsuarios() {
  return (
    <ExigePerfil permitidos={["admin"]}>
      <GestaoUsuarios />
    </ExigePerfil>
  );
}
