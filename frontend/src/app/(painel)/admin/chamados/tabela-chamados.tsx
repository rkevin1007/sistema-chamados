"use client";

import clsx from "clsx";
import { Download, SearchX, Table2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { CampoBusca, FiltroPrioridade } from "@/components/filtros";
import { IconePrioridade, IconeStatus } from "@/components/icones";
import { MenuStatus } from "@/components/menu-status";
import { Paginacao } from "@/components/paginacao";
import { Pessoa } from "@/components/pessoa";
import { useToast } from "@/components/toast";
import { BarraPagina, Botao, EstadoVazio, ErroApi, Skeleton } from "@/components/ui";
import {
  api,
  ApiError,
  type Chamado,
  type FiltrosChamados,
  type Ordenacao,
  type Pagina,
  type Prioridade,
  type StatusChamado,
} from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { codigo, formatarData, idade, ORDEM_STATUS, PRIORIDADE, STATUS } from "@/lib/format";
import { useAgora, useAtrasado, useCarregar } from "@/lib/hooks";

const TAMANHO = 20;

const ORDENACOES: { valor: Ordenacao; rotulo: string }[] = [
  { valor: "recentes", rotulo: "Mais recentes" },
  { valor: "antigos", rotulo: "Mais antigos" },
  { valor: "urgencia", rotulo: "Mais urgentes" },
];

/** Gera um CSV (abre no Excel) com todos os chamados do filtro atual. */
async function exportarCsv(filtros: FiltrosChamados) {
  const todos: Chamado[] = [];
  for (let pagina = 1; ; pagina++) {
    const resultado = await api.listarChamados({ ...filtros, pagina, tamanho: 100 });
    todos.push(...resultado.itens);
    if (pagina >= resultado.paginas) break;
  }

  const escapar = (v: string) => `"${v.replaceAll('"', '""')}"`;
  const linhas = [
    ["Código", "Título", "Descrição", "Prioridade", "Status", "Cliente", "Técnico", "Aberto em"].join(";"),
    ...todos.map((c) =>
      [
        codigo(c.id),
        escapar(c.titulo),
        escapar(c.descricao),
        PRIORIDADE[c.prioridade].rotulo,
        STATUS[c.status].rotulo,
        escapar(c.cliente.nome),
        escapar(c.tecnico?.nome ?? ""),
        formatarData(c.criado_em),
      ].join(";"),
    ),
  ];
  // O caractere invisível no início (BOM) faz o Excel reconhecer os acentos.
  const blob = new Blob(["\uFEFF" + linhas.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "relatorio-chamados.csv";
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Todos os chamados, com filtros, ordenação e paginação feitos pela API
 * (GET /chamados?status=...&prioridade=...&busca=...&ordenar=...&pagina=...).
 */
export function TabelaChamados() {
  const router = useRouter();
  const agora = useAgora();
  const notificar = useToast();
  const { destaque } = useChamados();

  const [status, setStatus] = useState<StatusChamado | undefined>();
  const [prioridade, setPrioridade] = useState<Prioridade | "todas">("todas");
  const [busca, setBusca] = useState("");
  const [ordenar, setOrdenar] = useState<Ordenacao>("recentes");
  const [pagina, setPagina] = useState(1);
  const [exportando, setExportando] = useState(false);

  const buscaAtrasada = useAtrasado(busca.trim());
  const filtros: FiltrosChamados = {
    status,
    prioridade: prioridade === "todas" ? undefined : prioridade,
    busca: buscaAtrasada || undefined,
    ordenar,
  };
  const chaveFiltros = JSON.stringify(filtros);

  // Guarda junto a "chave" da consulta: se ela não bate com os filtros atuais,
  // a tela sabe que está carregando a nova página (sem estado extra).
  const chave = `${chaveFiltros}|${pagina}`;
  const [carga, setCarga] = useState<{ chave: string; dados: Pagina<Chamado> } | null>(null);
  const [erro, setErro] = useState<ApiError | null>(null);
  const resultado = carga?.dados ?? null;
  const carregando = carga?.chave !== chave;

  const carregar = useCallback(async () => {
    try {
      const dados = await api.listarChamados({ ...JSON.parse(chaveFiltros), pagina, tamanho: TAMANHO });
      setCarga({ chave: `${chaveFiltros}|${pagina}`, dados });
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e : new ApiError("desconhecido", String(e)));
    }
  }, [chaveFiltros, pagina]);

  useCarregar(carregar);

  // Filtro novo sempre começa da primeira página.
  function filtrar(acao: () => void) {
    acao();
    setPagina(1);
  }

  // Mudou o status pela tabela: atualiza só aquela linha.
  const aoMudar = (atualizado: Chamado) =>
    setCarga(
      (atual) =>
        atual && {
          ...atual,
          dados: {
            ...atual.dados,
            itens: atual.dados.itens.map((c) => (c.id === atualizado.id ? atualizado : c)),
          },
        },
    );

  const filtrando = status || prioridade !== "todas" || buscaAtrasada;

  return (
    <>
      <BarraPagina
        trilha={<span className="font-medium text-texto">Todos os chamados</span>}
        acoes={
          <Botao
            variante="secundario"
            carregando={exportando}
            disabled={!resultado?.total}
            onClick={async () => {
              setExportando(true);
              try {
                await exportarCsv(filtros);
              } catch {
                notificar({ tipo: "erro", titulo: "Não foi possível exportar o CSV" });
              } finally {
                setExportando(false);
              }
            }}
          >
            {!exportando && <Download className="size-3.5" />}
            Exportar CSV
          </Botao>
        }
      />

      {/* Abas de status + filtros */}
      <div className="flex flex-col gap-2 border-b border-linha px-4 py-2.5 sm:px-6 xl:flex-row xl:items-center">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
          {([undefined, ...ORDEM_STATUS] as const).map((s) => (
            <button
              key={s ?? "todos"}
              onClick={() => filtrar(() => setStatus(s))}
              className={clsx(
                "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition",
                status === s ? "bg-hover text-texto" : "text-suave hover:text-texto-2",
              )}
            >
              {s && <IconeStatus status={s} className="size-3" />}
              {s ? STATUS[s].rotulo : "Todos"}
            </button>
          ))}
        </div>
        <div className="hidden flex-1 xl:block" />
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <FiltroPrioridade valor={prioridade} aoMudar={(p) => filtrar(() => setPrioridade(p))} />
          <select
            value={ordenar}
            onChange={(e) => filtrar(() => setOrdenar(e.target.value as Ordenacao))}
            aria-label="Ordenar"
            className="h-7 rounded-md border border-linha bg-fundo/50 px-2 text-xs text-texto-2 focus:border-destaque/60 focus:outline-none"
          >
            {ORDENACOES.map((o) => (
              <option key={o.valor} value={o.valor}>
                {o.rotulo}
              </option>
            ))}
          </select>
          <CampoBusca
            valor={busca}
            aoMudar={(v) => filtrar(() => setBusca(v))}
            placeholder="Título, descrição ou CH-12…"
          />
        </div>
      </div>

      {erro && !resultado ? (
        <ErroApi mensagem={erro.message} aoTentar={carregar} />
      ) : !resultado ? (
        <div className="space-y-px p-4 sm:px-6">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-11 w-full" />
          ))}
        </div>
      ) : resultado.total === 0 ? (
        filtrando ? (
          <EstadoVazio
            className="my-auto"
            icone={SearchX}
            titulo="Nenhum chamado com esses filtros"
            descricao="Ajuste os filtros ou a busca."
          />
        ) : (
          <EstadoVazio
            className="my-auto"
            icone={Table2}
            titulo="Nenhum chamado registrado"
            descricao="Quando os clientes abrirem chamados, eles aparecem aqui."
          />
        )
      ) : (
        <div className={clsx("transition-opacity", carregando && "opacity-60")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-[13px]">
              <thead className="border-b border-linha text-left text-xs text-apagado">
                <tr>
                  <th className="w-10 py-2.5 pr-3 pl-4 font-medium sm:pl-6">
                    <span className="sr-only">Prioridade</span>
                  </th>
                  <th className="w-16 px-3 py-2.5 font-medium">Código</th>
                  <th className="px-3 py-2.5 font-medium">Título</th>
                  <th className="w-36 px-3 py-2.5 font-medium">Cliente</th>
                  <th className="w-36 px-3 py-2.5 font-medium">Técnico</th>
                  <th className="w-44 py-2.5 pr-4 pl-3 font-medium sm:pr-6 xl:pr-3">Status</th>
                  <th className="w-44 py-2.5 pr-4 pl-3 font-medium max-xl:hidden sm:pr-6">Aberto em</th>
                </tr>
              </thead>
              <tbody>
                {resultado.itens.map((c) => (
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
                    <td className="max-w-0 px-3 py-2 text-texto-2">
                      <Pessoa usuario={c.cliente} className="max-w-full" />
                    </td>
                    <td className="max-w-0 px-3 py-2 text-texto-2">
                      <Pessoa usuario={c.tecnico} className="max-w-full" />
                    </td>
                    <td className="py-1 pr-4 pl-3 whitespace-nowrap sm:pr-6 xl:pr-3" onClick={(e) => e.stopPropagation()}>
                      <MenuStatus
                        chamado={c}
                        comRotulo
                        alinhar="esquerda"
                        className="-ml-2 w-fit"
                        aoMudar={aoMudar}
                      />
                    </td>
                    <td className="py-2 pr-4 pl-3 whitespace-nowrap text-suave max-xl:hidden sm:pr-6">
                      {formatarData(c.criado_em)}
                      <span className="ml-1.5 text-xs text-apagado">· {idade(c.criado_em, agora)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Paginacao
            pagina={resultado.pagina}
            paginas={resultado.paginas}
            total={resultado.total}
            tamanho={resultado.tamanho}
            aoMudar={setPagina}
            rotulo="chamados"
          />
        </div>
      )}
    </>
  );
}
