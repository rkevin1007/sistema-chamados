"use client";

import { LogIn, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { PERFIS, type Perfil } from "@/lib/perfil";
import { useSessao } from "@/lib/sessao";
import { classesBotao, EstadoVazio, ErroApi, Skeleton } from "./ui";

/**
 * Só mostra o conteúdo para os perfis permitidos.
 * O proxy.ts já redireciona antes, e a API valida de novo em cada rota:
 * isto aqui é só a camada visual.
 */
export function ExigePerfil({
  permitidos,
  children,
}: {
  permitidos: Perfil[];
  children: React.ReactNode;
}) {
  const { usuario, erro, recarregar } = useSessao();

  if (erro && usuario === undefined) {
    return <ErroApi mensagem={erro.message} aoTentar={recarregar} />;
  }

  if (usuario === undefined) {
    return (
      <div className="space-y-3 p-6">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    );
  }

  if (usuario === null) {
    return (
      <EstadoVazio
        className="my-auto"
        icone={LogIn}
        titulo="Sua sessão terminou"
        descricao="Entre de novo para continuar de onde parou."
        acao={
          <Link href="/" className={classesBotao()}>
            Entrar
          </Link>
        }
      />
    );
  }

  if (!permitidos.includes(usuario.perfil)) {
    return (
      <EstadoVazio
        className="my-auto"
        icone={ShieldAlert}
        titulo="Você não tem acesso a esta área"
        descricao={`Ela é exclusiva para ${permitidos
          .map((p) => PERFIS[p].rotulo.toLowerCase())
          .join(" e ")}.`}
        acao={
          <Link href={PERFIS[usuario.perfil].inicio} className={classesBotao("secundario")}>
            Voltar para o início
          </Link>
        }
      />
    );
  }

  return children;
}
