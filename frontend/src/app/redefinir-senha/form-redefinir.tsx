"use client";

import { CircleCheckBig } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { FormNovaSenha } from "@/components/nova-senha";
import { classesBotao } from "@/components/ui";
import { api } from "@/lib/api";

// O token do e-mail vem depois do "#": essa parte do endereço nunca sai do navegador.
function assinar(aoMudar: () => void) {
  window.addEventListener("hashchange", aoMudar);
  return () => window.removeEventListener("hashchange", aoMudar);
}
const lerToken = () => window.location.hash.slice(1);

export function FormRedefinir() {
  const token = useSyncExternalStore<string | null>(assinar, lerToken, () => null);
  const [pronto, setPronto] = useState(false);

  if (pronto) {
    return (
      <div role="status">
        <CircleCheckBig className="size-9 text-sucesso" strokeWidth={1.75} aria-hidden />
        <h1 className="mt-4 text-titulo font-bold tracking-tight">Senha criada</h1>
        <p className="mt-2 mb-6 text-texto-2">Agora é só entrar com a nova senha.</p>
        <Link href="/" className={classesBotao("primario", "lg")}>
          Entrar
        </Link>
      </div>
    );
  }

  if (token === "") {
    return (
      <>
        <h1 className="text-titulo font-bold tracking-tight">Link incompleto</h1>
        <p className="mt-2 mb-6 text-texto-2">Abra o link direto do e-mail ou peça um novo.</p>
        <Link href="/esqueci-senha" className={classesBotao("primario", "lg")}>
          Pedir novo link
        </Link>
      </>
    );
  }

  return (
    <>
      <h1 className="text-titulo font-bold tracking-tight">Criar nova senha</h1>
      <p className="mt-1.5 mb-6 text-suave">Ela substitui a senha que você esqueceu.</p>
      <FormNovaSenha
        botao="Salvar nova senha"
        aoEnviar={async (nova) => {
          await api.redefinirSenha(token ?? "", nova);
          setPronto(true);
        }}
      />
      <p className="mt-5 text-suave">
        O link venceu?{" "}
        <Link href="/esqueci-senha" className="font-semibold text-ligacao underline underline-offset-4">
          Pedir novo link
        </Link>
      </p>
    </>
  );
}
