import type { Metadata } from "next";
import { ExigePerfil } from "@/components/exige-perfil";
import { Visitas } from "./visitas";

export const metadata: Metadata = { title: "Visitas" };

export default function PaginaVisitas() {
  return (
    <ExigePerfil permitidos={["tecnico", "admin"]}>
      <Visitas />
    </ExigePerfil>
  );
}
