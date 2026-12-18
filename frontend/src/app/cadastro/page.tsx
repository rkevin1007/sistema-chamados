import type { Metadata } from "next";
import { FundoMarca } from "@/components/fundo-marca";
import { FormCadastro } from "./form-cadastro";

export const metadata: Metadata = { title: "Criar conta" };

export default function PaginaCadastro() {
  return (
    <FundoMarca>
      <div className="mx-auto w-full max-w-md">
        <FormCadastro />
      </div>
    </FundoMarca>
  );
}
