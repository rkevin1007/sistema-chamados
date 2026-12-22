"use client";

import clsx from "clsx";
import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { EtiquetaStatus } from "@/components/icones";
import { Trajeto } from "@/components/trajeto";
import { CabecalhoPagina, classesBotao, ErroApi, Folha, Pagina, Skeleton } from "@/components/ui";
import type { Chamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { codigo, formatarData, tempoDecorrido } from "@/lib/format";
import { useAgora } from "@/lib/hooks";
import { primeiroNome } from "@/lib/perfil";
import { avisoDeMensagens, situacao } from "@/lib/regras";
import { useUsuario } from "@/lib/sessao";
import { PROBLEMAS } from "./problemas";

export function MeusChamados() {
  const { chamados, erro, carregando, recarregar, destaque } = useChamados();
  const usuario = useUsuario();

  // A API devolve só os chamados deste cliente: o filtro é feito no back-end.
  const meus = [...(chamados ?? [])].sort((a, b) => b.id - a.id);
  const emAberto = meus.filter((c) => c.status !== "resolvido");
  const resolvidos = meus.filter((c) => c.status === "resolvido");

  if (erro && !chamados) {
    return (
      <Pagina>
        <ErroApi mensagem={erro.message} aoTentar={recarregar} />
      </Pagina>
    );
  }
  if (carregando) {
    return (
      <Pagina className="space-y-4">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-56 w-full max-w-3xl rounded-2xl" />
      </Pagina>
    );
  }

  // Sem nada em aberto, a tela vira direto a pergunta: qual é o problema?
  if (emAberto.length === 0) {
    return (
      <Pagina className="max-w-3xl">
        <CabecalhoPagina
          titulo={`Tudo certo por aí${usuario ? `, ${primeiroNome(usuario.nome)}` : ""}?`}
          descricao="Você não tem nenhum chamado em aberto. Se algo não estiver funcionando, escolha o motivo:"
        />
        <div className="mt-6">
          <ListaProblemas />
        </div>
        <Resolvidos chamados={resolvidos} destaque={destaque} />
      </Pagina>
    );
  }

  return (
    <Pagina>
      <CabecalhoPagina
        titulo="Meus chamados"
        descricao={
          emAberto.length === 1
            ? "Você tem 1 chamado em aberto."
            : `Você tem ${emAberto.length} chamados em aberto.`
        }
        acoes={
          // No computador, o botão já está no menu lateral.
          <Link href="/cliente/novo" className={clsx(classesBotao("primario", "lg"), "lg:hidden")}>
            <Plus className="size-5" aria-hidden />
            Abrir chamado
          </Link>
        }
      />

      <div className="mt-7 grid items-start gap-x-10 gap-y-10 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div>
          <ul className="space-y-4">
            {emAberto.map((c) => (
              <li key={c.id}>
                <Acompanhamento chamado={c} destacado={destaque === c.id} />
              </li>
            ))}
          </ul>
          <Resolvidos chamados={resolvidos} destaque={destaque} />
        </div>

        <aside>
          <h2 className="text-sub font-bold">Outro problema?</h2>
          <p className="mt-1 mb-3 text-suave">Escolha o motivo para abrir um novo chamado.</p>
          <ListaProblemas />
        </aside>
      </div>
    </Pagina>
  );
}

/** Chamado em aberto: em que pé está, quem age agora e o trajeto. O cartão todo leva aos detalhes. */
function Acompanhamento({ chamado, destacado }: { chamado: Chamado; destacado: boolean }) {
  const agora = useAgora();
  const { titulo, detalhe } = situacao(chamado, useUsuario());
  const novas = avisoDeMensagens(chamado.nao_lidas);
  return (
    <Link
      href={`/chamados/${chamado.id}${chamado.status === "em_andamento" ? "#conversa" : ""}`}
      className={clsx(
        "group block rounded-2xl bg-folha p-5 transition-shadow hover:shadow-[0_12px_32px_-12px_var(--sombra)] sm:p-7",
        destacado && "animate-brilho",
      )}
    >
      <p className="flex items-center gap-x-3 text-suave">
        <span className="min-w-0 truncate font-semibold text-texto-2">{chamado.titulo}</span>
        <span className="shrink-0 text-nota">
          {codigo(chamado.id)}, {tempoDecorrido(chamado.criado_em, agora)}
        </span>
      </p>
      {novas && (
        <p className="mt-3 inline-flex h-7 items-center rounded-md bg-destaque px-2.5 text-nota font-semibold text-white">
          {novas}
        </p>
      )}
      <h2 className="mt-3 text-[1.375rem] leading-tight font-bold tracking-tight">{titulo}</h2>
      <p className="mt-1 text-texto-2">{detalhe}</p>
      <div className="mt-6">
        <Trajeto status={chamado.status} />
      </div>
      <p className="mt-5 inline-flex items-center gap-1 font-semibold text-ligacao group-hover:underline group-hover:underline-offset-4">
        {chamado.status === "em_andamento" ? "Abrir conversa" : "Ver detalhes"}
        <ChevronRight className="size-4.5" aria-hidden />
      </p>
    </Link>
  );
}

function ListaProblemas() {
  return (
    <Folha className="overflow-hidden">
      <ul className="divide-y divide-linha">
        {PROBLEMAS.map(({ categoria, rotulo, icone: Icone }) => (
          <li key={categoria}>
            <Link
              href={`/cliente/novo?tipo=${categoria}`}
              className="flex min-h-14 items-center gap-3.5 px-4 font-semibold transition-colors -outline-offset-2 hover:bg-hover"
            >
              <Icone className="size-5 text-ligacao" aria-hidden />
              <span className="flex-1">{rotulo}</span>
              <ChevronRight className="size-4.5 text-suave" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Folha>
  );
}

function Resolvidos({ chamados, destaque }: { chamados: Chamado[]; destaque: number | null }) {
  if (chamados.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="text-sub font-bold">Já resolvidos</h2>
      <Folha className="mt-3 overflow-hidden">
        <ul className="divide-y divide-linha">
          {chamados.map((c) => (
            <li key={c.id}>
              <Link
                href={`/chamados/${c.id}`}
                className={clsx(
                  "flex flex-wrap items-center gap-x-4 gap-y-1.5 px-5 py-3.5 transition-colors -outline-offset-2 hover:bg-hover",
                  destaque === c.id && "animate-brilho",
                )}
              >
                <span className="min-w-0 flex-1 basis-56">
                  <span className="block truncate font-semibold">{c.titulo}</span>
                  <span className="text-nota text-suave">
                    {codigo(c.id)}, aberto em {formatarData(c.criado_em)}
                  </span>
                </span>
                <EtiquetaStatus status={c.status} />
              </Link>
            </li>
          ))}
        </ul>
      </Folha>
    </section>
  );
}
