"use client";

import { LogIn, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { PERFIS, type Perfil } from "@/lib/perfil";
import { useSessao } from "@/lib/sessao";
import { classesBotao, EstadoVazio, ErroApi, Pagina, Skeleton } from "./ui";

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
    return (
      <Pagina>
        <ErroApi mensagem={erro.message} aoTentar={recarregar} />
      </Pagina>
    );
  }

  if (usuario === undefined) {
    return (
      <Pagina className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-40 w-full rounded-2xl" />
      </Pagina>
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
