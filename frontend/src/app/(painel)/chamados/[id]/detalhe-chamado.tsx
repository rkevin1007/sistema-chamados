"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ExigePerfil } from "@/components/exige-perfil";
import { FichaChamado, FichaSkeleton } from "@/components/ficha-chamado";
import { classesBotao, Folha, Pagina } from "@/components/ui";
import { useUsuario } from "@/lib/sessao";

const VOLTAR = {
  cliente: { href: "/cliente", rotulo: "Meus chamados" },
  tecnico: { href: "/tecnico", rotulo: "Fila de atendimento" },
  admin: { href: "/admin/chamados", rotulo: "Todos os chamados" },
};

export function DetalheChamado() {
  return (
    <ExigePerfil permitidos={["cliente", "tecnico", "admin"]}>
      <Conteudo />
    </ExigePerfil>
  );
}

function Conteudo() {
  const params = useParams<{ id: string }>();
  const usuario = useUsuario();
  const id = Number(params.id);
  const voltar = VOLTAR[usuario?.perfil ?? "cliente"];

  return (
    <Pagina className="max-w-4xl">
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
          comoPagina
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
    <Pagina className="max-w-4xl">
      <Folha className="mt-13 p-4 sm:p-8">
        <FichaSkeleton />
      </Folha>
    </Pagina>
  );
}
