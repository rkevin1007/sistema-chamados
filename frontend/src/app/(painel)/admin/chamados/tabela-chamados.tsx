"use client";

import clsx from "clsx";
import { Download, SearchX, Table2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useState } from "react";
import { CampoBusca, Escolha, FiltroPrioridade } from "@/components/filtros";
import { EtiquetaPrioridade, EtiquetaStatus, ICONE_CATEGORIA } from "@/components/icones";
import { Paginacao } from "@/components/paginacao";
import { useToast } from "@/components/toast";
import { Abas, Botao, CabecalhoPagina, ErroApi, EstadoVazio, Folha, Pagina, Skeleton } from "@/components/ui";
import {
  api,
  ApiError,
  type Chamado,
  type FiltrosChamados,
  type Ordenacao,
  type Pagina as PaginaApi,
  type Prioridade,
} from "@/lib/api";
import { CATEGORIA, codigo, formatarData, ORDEM_PRIORIDADE, ORDEM_STATUS, PRIORIDADE, STATUS } from "@/lib/format";
import { useAgora, useAtrasado, useCarregar } from "@/lib/hooks";
import { COR_PRAZO, situacaoDoPrazo } from "@/lib/prazo";

const TAMANHO = 20;

const ORDENACOES: { valor: Ordenacao; rotulo: string }[] = [
  { valor: "recentes", rotulo: "Mais recentes" },
  { valor: "antigos", rotulo: "Mais antigos" },
  { valor: "urgencia", rotulo: "Mais urgentes" },
];

const ABAS = [
  { valor: "todos" as const, rotulo: "Todos" },
  ...ORDEM_STATUS.map((s) => ({ valor: s, rotulo: STATUS[s].rotulo })),
  { valor: "vencidos" as const, rotulo: "Fora do prazo" },
];
type Aba = (typeof ABAS)[number]["valor"];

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
    ["Código", "Título", "Descrição", "Motivo", "Prioridade", "Status", "Cliente", "Técnico", "Aberto em", "Prazo"].join(";"),
    ...todos.map((c) =>
      [
        codigo(c.id),
        escapar(c.titulo),
        escapar(c.descricao),
        CATEGORIA[c.categoria].rotulo,
        PRIORIDADE[c.prioridade].rotulo,
        STATUS[c.status].rotulo,
        escapar(c.cliente.nome),
        escapar(c.tecnico?.nome ?? ""),
        formatarData(c.criado_em),
        formatarData(c.prazo),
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
 * Os filtros iniciais podem vir do endereço: é assim que o painel abre a lista filtrada.
 * A key recomeça a tabela quando esse endereço muda.
 */
export function TabelaChamados() {
  const parametros = useSearchParams();
  return (
    <Tabela
      key={parametros.toString()}
      statusInicial={ABAS.find((a) => a.valor === parametros.get("status"))?.valor ?? "todos"}
      prioridadeInicial={ORDEM_PRIORIDADE.find((p) => p === parametros.get("prioridade")) ?? "todas"}
    />
  );
}

function Tabela({
  statusInicial,
  prioridadeInicial,
}: {
  statusInicial: Aba;
  prioridadeInicial: Prioridade | "todas";
}) {
  const router = useRouter();
  const notificar = useToast();

  const [status, setStatus] = useState(statusInicial);
  const [prioridade, setPrioridade] = useState(prioridadeInicial);
  const [busca, setBusca] = useState("");
  const [ordenar, setOrdenar] = useState<Ordenacao>("recentes");
  const [pagina, setPagina] = useState(1);
  const [exportando, setExportando] = useState(false);

  const buscaAtrasada = useAtrasado(busca.trim());
  const filtros: FiltrosChamados = {
    status: status === "todos" || status === "vencidos" ? undefined : status,
    vencidos: status === "vencidos" || undefined,
    prioridade: prioridade === "todas" ? undefined : prioridade,
    busca: buscaAtrasada || undefined,
    ordenar,
  };
  const chaveFiltros = JSON.stringify(filtros);

  // Guarda junto a "chave" da consulta: se ela não bate com os filtros atuais,
  // a tela sabe que está carregando a nova página (sem estado extra).
  const chave = `${chaveFiltros}|${pagina}`;
  const [carga, setCarga] = useState<{ chave: string; dados: PaginaApi<Chamado> } | null>(null);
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

  async function exportar() {
    setExportando(true);
    try {
      await exportarCsv(filtros);
    } catch {
      notificar({ tipo: "erro", titulo: "Não foi possível baixar a planilha", descricao: "Tente de novo em instantes." });
    } finally {
      setExportando(false);
    }
  }

  const filtrando = status !== "todos" || prioridade !== "todas" || buscaAtrasada !== "";

  return (
    <Pagina className="max-w-none!">
      <CabecalhoPagina
        titulo="Todos os chamados"
        descricao="Pesquise em todo o histórico e baixe o resultado para abrir no Excel."
        acoes={
          <Botao variante="secundario" carregando={exportando} disabled={!resultado?.total} onClick={() => void exportar()}>
            {!exportando && <Download className="size-4.5" aria-hidden />}
            Baixar planilha
          </Botao>
        }
      />

      <div className="mt-6 space-y-3">
        <Abas abas={ABAS} ativa={status} aoMudar={(s) => filtrar(() => setStatus(s))} rotulo="Situação" />
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_14rem_11rem]">
          <CampoBusca
            valor={busca}
            aoMudar={(v) => filtrar(() => setBusca(v))}
            placeholder="Título, descrição ou número"
            className="sm:max-lg:col-span-2"
          />
          <FiltroPrioridade valor={prioridade} aoMudar={(p) => filtrar(() => setPrioridade(p))} />
          <Escolha
            valor={ordenar}
            aoMudar={(o) => filtrar(() => setOrdenar(o))}
            opcoes={ORDENACOES}
            rotulo="Ordenar por"
          />
        </div>
      </div>

      <div className="mt-4">
        {erro && !resultado ? (
          <ErroApi mensagem={erro.message} aoTentar={carregar} />
        ) : !resultado ? (
          <Skeleton className="h-96 w-full rounded-2xl" />
        ) : resultado.total === 0 ? (
          <Folha>
            {filtrando ? (
              <EstadoVazio
                icone={SearchX}
                titulo="Nenhum chamado com esses filtros"
                acao={
                  <Botao
                    variante="secundario"
                    onClick={() =>
                      filtrar(() => {
                        setStatus("todos");
                        setPrioridade("todas");
                        setBusca("");
                      })
                    }
                  >
                    Limpar filtros
                  </Botao>
                }
              />
            ) : (
              <EstadoVazio
                icone={Table2}
                titulo="Nenhum chamado registrado"
                descricao="Quando os clientes abrirem chamados, eles aparecem aqui."
              />
            )}
          </Folha>
        ) : (
          <Folha className={clsx("overflow-hidden transition-opacity", carregando && "opacity-60")}>
            {/* Celular: lista. Computador: tabela. */}
            <ul className="divide-y divide-linha md:hidden">
              {resultado.itens.map((c) => (
                <li key={c.id}>
                  <Link href={`/chamados/${c.id}`} className="flex gap-3.5 px-4 py-4 -outline-offset-2">
                    <IconeChamado chamado={c} />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold wrap-anywhere">{c.titulo}</span>
                      <span className="mt-0.5 block text-nota text-suave">
                        {codigo(c.id)}, {c.cliente.nome}, {formatarData(c.criado_em)}
                      </span>
                      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <EtiquetaStatus status={c.status} />
                        <EtiquetaPrioridade prioridade={c.prioridade} />
                        <AvisoPrazo chamado={c} />
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            <table className="w-full max-md:hidden">
              <thead className="border-b border-linha text-left text-nota text-suave">
                <tr>
                  <th scope="col" className="py-3 pr-3 pl-5 font-semibold">
                    Chamado
                  </th>
                  <th scope="col" className="w-48 px-3 py-3 font-semibold max-2xl:hidden">
                    Cliente
                  </th>
                  <th scope="col" className="w-32 px-3 py-3 font-semibold max-lg:hidden xl:w-40 2xl:w-48">
                    Técnico
                  </th>
                  <th scope="col" className="w-39 px-3 py-3 font-semibold">
                    Situação
                  </th>
                  <th scope="col" className="w-25 px-3 py-3 font-semibold">
                    Prioridade
                  </th>
                  <th scope="col" className="w-40 py-3 pr-5 pl-3 font-semibold max-xl:hidden">
                    Prazo
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-linha">
                {resultado.itens.map((c) => (
                  // A linha toda é clicável com o mouse. No teclado, o caminho é o link do título.
                  <tr
                    key={c.id}
                    onClick={() => router.push(`/chamados/${c.id}`)}
                    className="cursor-pointer transition-colors hover:bg-hover"
                  >
                    <td className="max-w-0 py-3.5 pr-3 pl-5">
                      <div className="flex items-center gap-3.5">
                        <IconeChamado chamado={c} />
                        <div className="min-w-0">
                          <Link
                            href={`/chamados/${c.id}`}
                            onClick={(e) => e.stopPropagation()}
                            className="line-clamp-2 font-semibold wrap-anywhere"
                          >
                            {c.titulo}
                          </Link>
                          <span className="block text-nota text-suave">
                            {codigo(c.id)}, <span className="2xl:hidden">{c.cliente.nome}</span>
                            <span className="max-2xl:hidden">{CATEGORIA[c.categoria].rotulo.toLowerCase()}</span>
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="max-w-0 px-3 py-3 wrap-anywhere max-2xl:hidden">{c.cliente.nome}</td>
                    <td className="max-w-0 px-3 py-3 wrap-anywhere max-lg:hidden">
                      {c.tecnico?.nome ?? <span className="text-suave">Sem técnico</span>}
                    </td>
                    <td className="px-3 py-3">
                      <EtiquetaStatus status={c.status} />
                    </td>
                    <td className="px-3 py-3">
                      <EtiquetaPrioridade prioridade={c.prioridade} curta />
                    </td>
                    <td className="py-3 pr-5 pl-3 whitespace-nowrap text-texto-2 max-xl:hidden">
                      {formatarData(c.prazo)}
                      <AvisoPrazo chamado={c} className="block" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="border-t border-linha">
              <Paginacao
                pagina={resultado.pagina}
                paginas={resultado.paginas}
                total={resultado.total}
                tamanho={resultado.tamanho}
                aoMudar={setPagina}
                rotulo={["chamado", "chamados"]}
              />
            </div>
          </Folha>
        )}
      </div>
    </Pagina>
  );
}

/** "vence em 1 hora" ou "venceu há 2 dias". Em dia ou resolvido, não aparece. */
function AvisoPrazo({ chamado, className }: { chamado: Chamado; className?: string }) {
  const prazo = situacaoDoPrazo(chamado, useAgora());
  if (!prazo || prazo.nivel === "em_dia") return null;
  return <span className={clsx("text-nota font-semibold", COR_PRAZO[prazo.nivel], className)}>{prazo.texto}</span>;
}

/** O motivo no quadrado dos cartões. Resolvido fica verde; urgente em aberto, laranja. */
function IconeChamado({ chamado }: { chamado: Chamado }) {
  const Icone = ICONE_CATEGORIA[chamado.categoria];
  const urgente = chamado.prioridade === "alta" && chamado.status !== "resolvido";
  return (
    <span
      aria-hidden
      className={clsx(
        "flex size-10 shrink-0 items-center justify-center rounded-xl",
        chamado.status === "resolvido" ? "bg-sucesso-tinta text-sucesso" : urgente ? "bg-alerta-tinta text-alerta" : "bg-tinta text-ligacao",
      )}
    >
      <Icone className="size-5" />
    </span>
  );
}
