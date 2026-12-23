import type { Metadata } from "next";
import { Entrada } from "@/components/entrada";
import { NovaACadaVisita } from "@/components/nova-a-cada-visita";
import { FormCadastro } from "./form-cadastro";

export const metadata: Metadata = { title: "Criar conta" };

export default function PaginaCadastro() {
  return (
    <Entrada>
      <NovaACadaVisita>
        <FormCadastro />
      </NovaACadaVisita>
    </Entrada>
  );
}
