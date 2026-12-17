"use client";

import clsx from "clsx";
import { ArrowDown, ArrowUp, Download, SearchX, Table2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CampoBusca, FiltroPrioridade } from "@/components/filtros";
import { IconePrioridade, IconeStatus } from "@/components/icones";
import { MenuStatus } from "@/components/menu-status";
import { BarraPagina, Botao, EstadoVazio, ErroApi, Skeleton } from "@/components/ui";
import type { Chamado, Prioridade, StatusChamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { codigo, formatarData, idade, ORDEM_STATUS, PRIORIDADE, STATUS } from "@/lib/format";
import { useAgora } from "@/lib/hooks";

type Coluna = "id" | "prioridade" | "status" | "criado_em";
type Ordem = { coluna: Coluna; direcao: "asc" | "desc" };

function comparar(coluna: Coluna) {
  return (a: Chamado, b: Chamado) => {
    switch (coluna) {
      case "prioridade":
        return PRIORIDADE[a.prioridade].peso - PRIORIDADE[b.prioridade].peso;
      case "status":
        return ORDEM_STATUS.indexOf(a.status) - ORDEM_STATUS.indexOf(b.status);
      case "criado_em":
        return Date.parse(a.criado_em) - Date.parse(b.criado_em);
      default:
        return a.id - b.id;
    }
  };
}

/** Gera um CSV (abre no Excel) com os chamados filtrados. */
function exportarCsv(chamados: Chamado[]) {
  const escapar = (v: string) => `"${v.replaceAll('"', '""')}"`;
  const linhas = [
    ["Código", "Título", "Descrição", "Prioridade", "Status", "Aberto em"].join(";"),
    ...chamados.map((c) =>
      [
        codigo(c.id),
        escapar(c.titulo),
        escapar(c.descricao),
        PRIORIDADE[c.prioridade].rotulo,
        STATUS[c.status].rotulo,
        formatarData(c.criado_em),
      ].join(";"),
    ),
  ];
  // ﻿ faz o Excel reconhecer os acentos.
  const blob = new Blob(["﻿" + linhas.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "relatorio-chamados.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export function TabelaChamados() {
  const router = useRouter();
  const agora = useAgora();
  const { chamados, erro, carregando, recarregar, destaque } = useChamados();

  const [status, setStatus] = useState<StatusChamado | "todos">("todos");
  const [prioridade, setPrioridade] = useState<Prioridade | "todas">("todas");
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<Ordem>({ coluna: "id", direcao: "desc" });

  const lista = chamados ?? [];
  const termo = busca.trim().toLowerCase();
  const visiveis = lista
    .filter((c) => status === "todos" || c.status === status)
    .filter((c) => prioridade === "todas" || c.prioridade === prioridade)
    .filter(
      (c) =>
        !termo ||
        c.titulo.toLowerCase().includes(termo) ||
        c.descricao.toLowerCase().includes(termo) ||
        codigo(c.id).toLowerCase().includes(termo),
    )
    .sort((a, b) => comparar(ordem.coluna)(a, b) * (ordem.direcao === "asc" ? 1 : -1));

  function ordenarPor(coluna: Coluna) {
    setOrdem((o) =>
      o.coluna === coluna
        ? { coluna, direcao: o.direcao === "asc" ? "desc" : "asc" }
        : { coluna, direcao: "desc" },
    );
  }

  const contar = (s: StatusChamado | "todos") =>
    s === "todos" ? lista.length : lista.filter((c) => c.status === s).length;

  return (
    <>
      <BarraPagina
        trilha={<span className="font-medium text-texto">Todos os chamados</span>}
        acoes={
          <Botao variante="secundario" onClick={() => exportarCsv(visiveis)} disabled={visiveis.length === 0}>
            <Download className="size-3.5" />
            Exportar CSV
          </Botao>
        }
      />

      {/* Abas de status + filtros */}
      <div className="flex flex-col gap-2 border-b border-linha px-4 py-2.5 sm:px-6 xl:flex-row xl:items-center">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
          {(["todos", ...ORDEM_STATUS] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatus(s)}
              className={clsx(
                "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition",
                status === s ? "bg-hover text-texto" : "text-suave hover:text-texto-2",
              )}
            >
              {s !== "todos" && <IconeStatus status={s} className="size-3" />}
              {s === "todos" ? "Todos" : STATUS[s].rotulo}
              <span className="text-apagado tabular-nums">{contar(s)}</span>
            </button>
          ))}
        </div>
        <div className="hidden flex-1 xl:block" />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <FiltroPrioridade valor={prioridade} aoMudar={setPrioridade} />
          <CampoBusca valor={busca} aoMudar={setBusca} />
        </div>
      </div>

      {erro && !chamados ? (
        <ErroApi mensagem={erro.message} aoTentar={recarregar} />
      ) : carregando ? (
        <div className="space-y-px p-4 sm:px-6">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-11 w-full" />
          ))}
        </div>
      ) : lista.length === 0 ? (
        <EstadoVazio
          className="my-auto"
          icone={Table2}
          titulo="Nenhum chamado registrado"
          descricao="Quando os clientes abrirem chamados, eles aparecem aqui."
        />
      ) : visiveis.length === 0 ? (
        <EstadoVazio
          className="my-auto"
          icone={SearchX}
          titulo="Nenhum chamado com esses filtros"
          descricao="Ajuste os filtros ou a busca."
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead className="border-b border-linha text-left text-xs text-apagado">
                <tr>
                  <Cabecalho coluna="prioridade" ordem={ordem} aoOrdenar={ordenarPor} className="w-10 pl-4 sm:pl-6">
                    <span className="sr-only">Prioridade</span>
                  </Cabecalho>
                  <Cabecalho coluna="id" ordem={ordem} aoOrdenar={ordenarPor} className="w-20">
                    Código
                  </Cabecalho>
                  <th className="px-3 py-2.5 font-medium">Título</th>
                  <Cabecalho coluna="status" ordem={ordem} aoOrdenar={ordenarPor} className="w-44">
                    Status
                  </Cabecalho>
                  <Cabecalho coluna="criado_em" ordem={ordem} aoOrdenar={ordenarPor} className="w-36 pr-4 sm:pr-6">
                    Aberto em
                  </Cabecalho>
                </tr>
              </thead>
              <tbody>
                {visiveis.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => router.push(`/chamados/${c.id}`)}
                    className={clsx(
                      "group cursor-pointer border-b border-linha-suave transition-colors hover:bg-hover/40",
                      destaque === c.id && "animate-brilho",
                    )}
                  >
                    <td className="py-2 pr-3 pl-4 sm:pl-6">
                      <IconePrioridade prioridade={c.prioridade} />
                    </td>
                    <td className="px-3 py-2 font-mono text-xs text-apagado">{codigo(c.id)}</td>
                    <td className="max-w-0 px-3 py-2">
                      <p className="truncate font-medium text-texto">{c.titulo}</p>
                    </td>
                    <td className="px-3 py-1" onClick={(e) => e.stopPropagation()}>
                      <MenuStatus chamado={c} comRotulo alinhar="esquerda" className="-ml-2 w-fit" />
                    </td>
                    <td className="py-2 pr-4 pl-3 whitespace-nowrap text-suave sm:pr-6">
                      {formatarData(c.criado_em)}
                      <span className="ml-1.5 text-xs text-apagado">· {idade(c.criado_em, agora)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="px-4 py-3 text-xs text-apagado sm:px-6">
            {visiveis.length} de {lista.length} chamados · clique em uma linha para abrir
          </p>
        </>
      )}
    </>
  );
}

function Cabecalho({
  coluna,
  ordem,
  aoOrdenar,
  className,
  children,
}: {
  coluna: Coluna;
  ordem: Ordem;
  aoOrdenar: (c: Coluna) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const ativa = ordem.coluna === coluna;
  const Icone = ordem.direcao === "asc" ? ArrowUp : ArrowDown;
  return (
    <th
      className={clsx("px-3 py-2.5 font-medium", className)}
      aria-sort={ativa ? (ordem.direcao === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        onClick={() => aoOrdenar(coluna)}
        title="Ordenar"
        className={clsx("inline-flex items-center gap-1 hover:text-texto-2", ativa && "text-texto-2")}
      >
        {children}
        {coluna === "prioridade" && !ativa && <IconePrioridade prioridade="media" className="size-3 opacity-50" />}
        {ativa && <Icone className="size-3" />}
      </button>
    </th>
  );
}
