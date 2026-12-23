"use client";

import clsx from "clsx";
import { SearchX, type LucideIcon } from "lucide-react";
import { useState } from "react";
import type { Chamado } from "@/lib/api";
import { LIMITE_LISTA, useChamados } from "@/lib/chamados";
import { codigo } from "@/lib/format";
import { GradeCartoes } from "./cartao-chamado";
import { CampoBusca } from "./filtros";
import { Botao, CabecalhoPagina, ErroApi, EstadoVazio, Pagina, Skeleton } from "./ui";

/** O que as telas de chamados têm em comum: título, busca, carregamento, erro e lista vazia. */
export function TelaChamados({
  titulo,
  filtro,
  descricao,
  vazio,
  comBusca = true,
  children,
}: {
  titulo: string;
  /** Quais chamados pertencem a esta tela. */
  filtro: (chamado: Chamado) => boolean;
  descricao: string;
  /** null = a tela nunca fica vazia (quem a usa trata esse caso antes). */
  vazio: { icone: LucideIcon; titulo: string; descricao: string; acao?: React.ReactNode } | null;
  comBusca?: boolean;
  /** Recebe só os chamados desta tela, já filtrados pela busca. */
  children: (chamados: Chamado[]) => React.ReactNode;
}) {
  const { chamados, total, erro, carregando, recarregar } = useChamados();
  const [busca, setBusca] = useState("");

  const daTela = (chamados ?? []).filter(filtro);
  const termo = busca.trim().toLowerCase();
  const encontrados = daTela.filter((c) =>
    [c.titulo, c.descricao, c.cliente.nome, c.tecnico?.nome ?? "", codigo(c.id)].some((t) =>
      t.toLowerCase().includes(termo),
    ),
  );

  return (
    <Pagina className="max-w-none!">
      <CabecalhoPagina
        titulo={titulo}
        descricao={descricao}
        acoes={
          comBusca && daTela.length > 0 && (
            <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Título, pessoa ou número" className="w-[calc(100vw-2rem)] sm:w-72" />
          )
        }
      />
      <div className="mt-7">
        {erro && !chamados ? (
          <ErroApi mensagem={erro.message} aoTentar={recarregar} />
        ) : carregando ? (
          <GradeCartoes>
            {[1, 2, 3].map((n) => (
              <li key={n}>
                <Skeleton className="h-52 w-full rounded-2xl" />
              </li>
            ))}
          </GradeCartoes>
        ) : daTela.length === 0 ? (
          vazio && <EstadoVazio className="rounded-2xl bg-folha py-20" {...vazio} />
        ) : encontrados.length === 0 ? (
          <EstadoVazio
            icone={SearchX}
            titulo={`Nada encontrado para “${busca.trim()}”`}
            acao={
              <Botao variante="secundario" onClick={() => setBusca("")}>
                Limpar busca
              </Botao>
            }
          />
        ) : (
          children(encontrados)
        )}
      </div>
      {total > LIMITE_LISTA && (
        <p className="mt-6 text-nota text-suave">
          Esta tela considera os {LIMITE_LISTA} chamados mais recentes, de {total}.
        </p>
      )}
    </Pagina>
  );
}

/** Grupos com um cartão só ficam lado a lado, quando há espaço; os maiores ocupam a linha toda. */
export function Grupos({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,21rem),1fr))] gap-x-4 gap-y-9">{children}</div>;
}

/** Um grupo de cartões com título, quantidade e uma frase que explica o grupo. */
export function Grupo({
  icone,
  titulo,
  quantidade,
  descricao,
  children,
}: {
  icone?: React.ReactNode;
  titulo: string;
  quantidade: number;
  descricao?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={clsx("flex min-w-0 flex-col", quantidade > 1 && "col-span-full")}>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-0.5">
        {icone}
        <h2 className="text-sub font-bold">
          {titulo} <span className="ml-1 font-semibold text-suave tabular-nums">{quantidade}</span>
        </h2>
        {descricao && <p className={clsx("text-suave", quantidade === 1 && "basis-full")}>{descricao}</p>}
      </div>
      {children}
    </section>
  );
}
