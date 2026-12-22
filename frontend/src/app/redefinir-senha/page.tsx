import type { Metadata } from "next";
import { Entrada } from "@/components/entrada";
import { NovaACadaVisita } from "@/components/nova-a-cada-visita";
import { FormRedefinir } from "./form-redefinir";

export const metadata: Metadata = { title: "Criar nova senha" };

export default function PaginaRedefinirSenha() {
  return (
    <Entrada>
      <NovaACadaVisita>
        <FormRedefinir />
      </NovaACadaVisita>
    </Entrada>
  );
}
