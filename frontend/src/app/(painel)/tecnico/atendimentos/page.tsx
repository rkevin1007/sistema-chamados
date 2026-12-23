import type { Metadata } from "next";
import { ExigePerfil } from "@/components/exige-perfil";
import { MeusAtendimentos } from "./meus-atendimentos";

export const metadata: Metadata = { title: "Meus atendimentos" };

export default function PaginaMeusAtendimentos() {
  return (
    <ExigePerfil permitidos={["tecnico", "admin"]}>
      <MeusAtendimentos />
    </ExigePerfil>
  );
}
