"use client";

import { ShieldAlert, UserRound } from "lucide-react";
import Link from "next/link";
import { PERFIS, usePerfil, type Perfil } from "@/lib/perfil";
import { classesBotao, EstadoVazio, Skeleton } from "./ui";

/**
 * Controle de acesso no front-end: só mostra o conteúdo para os perfis permitidos.
 * (Quando a API tiver autenticação, ela também deve validar o perfil.)
 */
export function ExigePerfil({
  permitidos,
  children,
}: {
  permitidos: Perfil[];
  children: React.ReactNode;
}) {
  const perfil = usePerfil();

  if (perfil === undefined) {
    return (
      <div className="space-y-3 p-6">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    );
  }

  if (perfil === null) {
    return (
      <EstadoVazio
        className="my-auto"
        icone={UserRound}
        titulo="Escolha como quer entrar"
        descricao="Entre como cliente, técnico ou administrador para usar o sistema."
        acao={
          <Link href="/" className={classesBotao()}>
            Escolher perfil
          </Link>
        }
      />
    );
  }

  if (!permitidos.includes(perfil)) {
    return (
      <EstadoVazio
        className="my-auto"
        icone={ShieldAlert}
        titulo="Você não tem acesso a esta área"
        descricao={`Ela é exclusiva para ${permitidos
          .map((p) => PERFIS[p].rotulo.toLowerCase())
          .join(" e ")}. Você entrou como ${PERFIS[perfil].rotulo.toLowerCase()}.`}
        acao={
          <Link href={PERFIS[perfil].inicio} className={classesBotao("secundario")}>
            Voltar para o início
          </Link>
        }
      />
    );
  }

  return children;
}
