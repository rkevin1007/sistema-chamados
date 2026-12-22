"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { ExigePerfil } from "@/components/exige-perfil";
import { FichaChamado, FichaSkeleton } from "@/components/ficha-chamado";
import { classesBotao, Folha, Pagina } from "@/components/ui";
import { useChamados } from "@/lib/chamados";
import { ETAPAS, etapaDe } from "@/lib/etapas";
import { useUsuario } from "@/lib/sessao";

/** Para onde o Voltar leva. A equipe volta para a etapa em que o chamado está agora. */
function useVoltar(id: number): { href: string; rotulo: string } {
  const usuario = useUsuario();
  const { chamados } = useChamados();
  const veioDaEtapa = useSearchParams().get("de") === "etapa";

  if (usuario?.perfil === "cliente") return { href: "/cliente", rotulo: "Meus chamados" };
  if (usuario?.perfil === "admin" && !veioDaEtapa) return { href: "/admin/chamados", rotulo: "Todos os chamados" };
  const chamado = chamados?.find((c) => c.id === id);
  return ETAPAS[chamado ? etapaDe(chamado, usuario) : "aguardando"];
}

export function DetalheChamado() {
  return (
    <ExigePerfil permitidos={["cliente", "tecnico", "admin"]}>
      <Conteudo />
    </ExigePerfil>
  );
}

function Conteudo() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const voltar = useVoltar(id);

  return (
    <Pagina className="max-w-[80rem]!">
      <Link
        href={voltar.href}
        className="-ml-2 inline-flex h-10 items-center gap-2 rounded-lg px-2 font-semibold text-ligacao hover:bg-hover"
      >
        <ArrowLeft className="size-4.5" aria-hidden />
        {voltar.rotulo}
      </Link>
      <Folha className="mt-3 p-4 sm:p-8">
        <FichaChamado
          key={id}
          id={id}
          acaoNaoEncontrado={
            <Link href={voltar.href} className={classesBotao("secundario")}>
              Voltar para {voltar.rotulo.toLowerCase()}
            </Link>
          }
        />
      </Folha>
    </Pagina>
  );
}

export function DetalheChamadoSkeleton() {
  return (
    <Pagina className="max-w-[80rem]!">
      <Folha className="mt-13 p-4 sm:p-8">
        <FichaSkeleton />
      </Folha>
    </Pagina>
  );
}
