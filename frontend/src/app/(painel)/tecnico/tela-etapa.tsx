"use client";

import { SearchX, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { GradeCartoes } from "@/components/cartao-chamado";
import { CampoBusca } from "@/components/filtros";
import { Botao, CabecalhoPagina, ErroApi, EstadoVazio, Pagina, Skeleton } from "@/components/ui";
import type { Chamado } from "@/lib/api";
import { LIMITE_LISTA, useChamados } from "@/lib/chamados";
import { ETAPAS, etapaDe, type Etapa } from "@/lib/etapas";
import { codigo } from "@/lib/format";
import { useUsuario } from "@/lib/sessao";

/** O que as quatro telas da equipe têm em comum: título, busca, carregamento, erro e lista vazia. */
export function TelaEtapa({
  etapa,
  descricao,
  vazio,
  children,
}: {
  etapa: Etapa;
  descricao: string;
  vazio: { icone: LucideIcon; titulo: string; descricao: string; acao?: React.ReactNode };
  /** Recebe só os chamados desta etapa, já filtrados pela busca. */
  children: (chamados: Chamado[]) => React.ReactNode;
}) {
  const { chamados, total, erro, carregando, recarregar } = useChamados();
  const usuario = useUsuario();
  const [busca, setBusca] = useState("");

  const daEtapa = (chamados ?? []).filter((c) => etapaDe(c, usuario) === etapa);
  const termo = busca.trim().toLowerCase();
  const encontrados = daEtapa.filter((c) =>
    [c.titulo, c.descricao, c.cliente.nome, c.tecnico?.nome ?? "", codigo(c.id)].some((t) =>
      t.toLowerCase().includes(termo),
    ),
  );

  return (
    <Pagina className="max-w-[92rem]!">
      <CabecalhoPagina
        titulo={ETAPAS[etapa].rotulo}
        descricao={descricao}
        acoes={
          daEtapa.length > 0 && (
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
        ) : daEtapa.length === 0 ? (
          <EstadoVazio className="rounded-2xl bg-folha py-20" {...vazio} />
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
    <section>
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-0.5">
        {icone}
        <h2 className="text-sub font-bold">
          {titulo} <span className="ml-1 font-semibold text-suave tabular-nums">{quantidade}</span>
        </h2>
        {descricao && <p className="text-suave">{descricao}</p>}
      </div>
      {children}
    </section>
  );
}
