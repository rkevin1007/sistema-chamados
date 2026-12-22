import type { Metadata } from "next";
import { Entrada } from "@/components/entrada";
import { NovaACadaVisita } from "@/components/nova-a-cada-visita";
import { FormEsqueci } from "./form-esqueci";

export const metadata: Metadata = { title: "Esqueci minha senha" };

export default function PaginaEsqueciSenha() {
  return (
    <Entrada>
      <NovaACadaVisita>
        <FormEsqueci />
      </NovaACadaVisita>
    </Entrada>
  );
}
