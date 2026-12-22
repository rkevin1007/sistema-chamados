"use client";

import clsx from "clsx";
import { ChartNoAxesColumn, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { IconePrioridade, IconeStatus } from "@/components/icones";
import { Avatar } from "@/components/pessoa";
import { CabecalhoPagina, ErroApi, EstadoVazio, Folha, Pagina, Skeleton } from "@/components/ui";
import { api, ApiError, type Chamado, type Indicadores, type Prioridade, type StatusChamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { idade, ORDEM_PRIORIDADE, ORDEM_STATUS, ordenarPorUrgencia, PRIORIDADE, STATUS } from "@/lib/format";
import { useAgora, useAtualizacaoAutomatica } from "@/lib/hooks";
import { primeiroNome } from "@/lib/perfil";

const MAXIMO_NA_ETAPA = 5;

const contar = (n: number, singular: string, plural: string) => `${n} ${n === 1 ? singular : plural}`;

function formatarHoras(horas: number | null) {
  if (horas === null) return "sem dados";
  if (horas < 1) return contar(Math.max(1, Math.round(horas * 60)), "minuto", "minutos");
  if (horas < 48) return `${horas.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} horas`;
  return contar(Math.round(horas / 24), "dia", "dias");
}

/** A situação de hoje em uma frase: é a primeira coisa que o administrador precisa saber. */
function resumo(dados: Indicadores) {
  const urgentes = dados.alta_prioridade_aguardando;
  if (urgentes > 0) {
    return urgentes === 1 ? "1 chamado urgente está aguardando" : `${urgentes} chamados urgentes estão aguardando`;
  }
  const aguardando = dados.por_status.aberto;
  if (aguardando > 0) {
    return aguardando === 1 ? "1 chamado aguardando, sem urgência alta" : `${aguardando} chamados aguardando, nenhum urgente`;
  }
  return "Nenhum chamado aguardando";
}

export function PainelAdmin() {
  const { chamados } = useChamados();
  const [dados, setDados] = useState<Indicadores | null>(null);
  const [erro, setErro] = useState<ApiError | null>(null);

  // Os números vêm prontos da API (GET /indicadores), calculados com GROUP BY no banco.
  const carregar = useCallback(async () => {
    try {
      setDados(await api.indicadores());
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e : new ApiError("desconhecido", String(e)));
    }
  }, []);
  useAtualizacaoAutomatica(carregar, 15_000);

  if (erro && !dados) {
    return (
      <Pagina>
        <ErroApi mensagem={erro.message} aoTentar={carregar} />
      </Pagina>
    );
  }
  if (!dados) {
    return (
      <Pagina className="space-y-6">
        <Skeleton className="h-9 w-96 max-w-full" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </Pagina>
    );
  }
  if (dados.total === 0) {
    return (
      <EstadoVazio
        className="my-auto"
        icone={ChartNoAxesColumn}
        titulo="Ainda não há chamados"
        descricao="Os indicadores aparecem aqui assim que os clientes abrirem os primeiros chamados."
      />
    );
  }

  const lista = [...(chamados ?? [])].sort(ordenarPorUrgencia);
  const aguardando = lista.filter((c) => c.status === "aberto");
  const atendendo = lista.filter((c) => c.status === "em_andamento");

  return (
    <Pagina>
      <CabecalhoPagina titulo={resumo(dados)} descricao="Situação de agora. Os números se atualizam sozinhos." />

      {/* As três etapas do atendimento, na ordem em que o chamado passa por elas.
          A primeira é a mais larga: é onde o cliente está esperando. */}
      <Folha className="mt-7 grid gap-y-9 p-5 sm:p-7 lg:grid-cols-[1.5fr_1.25fr_1fr]">
        <Etapa status="aberto" total={dados.por_status.aberto}>
          <ListaEtapa
            chamados={aguardando}
            total={dados.por_status.aberto}
            status="aberto"
            vazio="Todos os clientes já estão sendo atendidos."
            detalhe={(c, agora) => `${c.cliente.nome}, há ${idade(c.criado_em, agora)}`}
          />
        </Etapa>
        <Etapa status="em_andamento" total={dados.por_status.em_andamento}>
          <ListaEtapa
            chamados={atendendo}
            total={dados.por_status.em_andamento}
            status="em_andamento"
            vazio="Ninguém está atendendo agora."
            detalhe={(c) => (c.tecnico ? `com ${primeiroNome(c.tecnico.nome)}` : "sem técnico")}
          />
        </Etapa>
        <Etapa status="resolvido" total={dados.por_status.resolvido} ultima>
          <dl className="space-y-4">
            <div>
              <dt className="text-suave">Tempo médio até resolver</dt>
              <dd className="text-sub font-bold">{formatarHoras(dados.tempo_medio_resolucao_horas)}</dd>
            </div>
            <div>
              <dt className="text-suave">Já resolvidos</dt>
              <dd className="text-sub font-bold">
                {Math.round(dados.taxa_resolucao)}% <span className="font-medium text-suave">de {dados.total}</span>
              </dd>
            </div>
          </dl>
        </Etapa>
      </Folha>

      <div className="mt-10 grid gap-x-10 gap-y-10 xl:grid-cols-[1.4fr_1fr]">
        <Mapa dados={dados} />
        <Equipe tecnicos={dados.tecnicos} />
      </div>
    </Pagina>
  );
}

function Etapa({
  status,
  total,
  ultima = false,
  children,
}: {
  status: StatusChamado;
  total: number;
  ultima?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={clsx("min-w-0", !ultima && "lg:pr-8")}>
      <div className="flex items-center gap-2.5">
        <IconeStatus status={status} className="size-4.5" decorativo />
        <h2 className="font-bold whitespace-nowrap">{STATUS[status].rotulo}</h2>
        {/* Liga uma etapa à outra, como no trajeto do chamado. */}
        {!ultima && <span aria-hidden className="h-0.5 flex-1 rounded-full bg-trilho max-lg:hidden lg:-mr-6" />}
      </div>
      <p className="mt-2 mb-4 text-[2.5rem] leading-none font-bold tracking-tight">{total}</p>
      {children}
    </section>
  );
}

function ListaEtapa({
  chamados,
  total,
  status,
  vazio,
  detalhe,
}: {
  chamados: Chamado[];
  total: number;
  status: StatusChamado;
  vazio: string;
  detalhe: (c: Chamado, agora: number | null) => string;
}) {
  const agora = useAgora();
  if (total === 0) return <p className="text-suave">{vazio}</p>;
  const restantes = total - Math.min(chamados.length, MAXIMO_NA_ETAPA);
  return (
    <ul className="-mx-3">
      {chamados.slice(0, MAXIMO_NA_ETAPA).map((c) => (
        <li key={c.id}>
          <Link
            href={`/chamados/${c.id}`}
            className="flex items-start gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-hover"
          >
            <IconePrioridade prioridade={c.prioridade} className="mt-1 size-3.5" />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{c.titulo}</span>
              <span className="block truncate text-nota text-suave">{detalhe(c, agora)}</span>
            </span>
          </Link>
        </li>
      ))}
      {restantes > 0 && (
        <li>
          <Link
            href={`/admin/chamados?status=${status}`}
            className="flex items-center gap-1 rounded-lg px-3 py-2.5 font-semibold text-ligacao hover:bg-hover"
          >
            Ver mais {restantes}
            <ChevronRight className="size-4.5" aria-hidden />
          </Link>
        </li>
      )}
    </ul>
  );
}

/**
 * Prioridade × situação, com os totais. Quanto mais chamados, mais forte o azul.
 * Cada número abre a lista já filtrada.
 */
function Mapa({ dados }: { dados: Indicadores }) {
  const maior = Math.max(1, ...ORDEM_PRIORIDADE.flatMap((p) => ORDEM_STATUS.map((s) => dados.matriz[p][s])));
  const href = (filtros: { status?: StatusChamado; prioridade?: Prioridade }) =>
    `/admin/chamados?${new URLSearchParams(filtros)}`;
  const celula = "flex h-13 items-center justify-center rounded-lg font-semibold tabular-nums";

  return (
    <section className="min-w-0">
      <h2 className="text-sub font-bold">Prioridade e situação</h2>
      <p className="mt-0.5 text-suave">Clique em um número para ver esses chamados.</p>
      <table className="mt-4 w-full table-fixed border-separate border-spacing-0.5">
        <thead className="text-nota text-suave">
          <tr>
            <th className="w-[19%] text-left font-semibold" scope="col">
              <span className="sr-only">Prioridade</span>
            </th>
            {ORDEM_STATUS.map((s) => (
              <th key={s} scope="col" className="px-1 pb-1.5 align-bottom font-semibold">
                {STATUS[s].rotulo}
              </th>
            ))}
            <th scope="col" className="w-[15%] pb-1.5 align-bottom font-semibold">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {ORDEM_PRIORIDADE.map((p) => (
            <tr key={p}>
              <th scope="row" className="text-left font-semibold">
                <span className="flex items-center gap-2">
                  <IconePrioridade prioridade={p} decorativo />
                  {PRIORIDADE[p].rotulo}
                </span>
              </th>
              {ORDEM_STATUS.map((s) => {
                const n = dados.matriz[p][s];
                // De 12% a 45% de azul: o texto continua legível em todos os tons.
                const forca = 12 + Math.round((n / maior) * 33);
                return (
                  <td key={s} className="p-0">
                    {n === 0 ? (
                      <span className={clsx(celula, "bg-hover/60 text-suave")}>0</span>
                    ) : (
                      <Link
                        href={href({ status: s, prioridade: p })}
                        title={`${contar(n, "chamado", "chamados")}: prioridade ${PRIORIDADE[p].rotulo.toLowerCase()}, ${STATUS[s].rotulo.toLowerCase()}`}
                        className={clsx(celula, "hover:inset-ring-2 hover:inset-ring-ligacao")}
                        style={{ backgroundColor: `color-mix(in oklab, var(--destaque) ${forca}%, var(--folha))` }}
                      >
                        {n}
                      </Link>
                    )}
                  </td>
                );
              })}
              <td className="p-0 text-center font-semibold tabular-nums">{dados.por_prioridade[p]}</td>
            </tr>
          ))}
          <tr>
            <th scope="row" className="h-11 text-left font-semibold">
              Total
            </th>
            {ORDEM_STATUS.map((s) => (
              <td key={s} className="p-0 text-center font-semibold tabular-nums">
                {dados.por_status[s]}
              </td>
            ))}
            <td className="p-0 text-center font-bold tabular-nums">{dados.total}</td>
          </tr>
        </tbody>
      </table>
    </section>
  );
}

function Equipe({ tecnicos }: { tecnicos: Indicadores["tecnicos"] }) {
  return (
    <section className="min-w-0">
      <h2 className="text-sub font-bold">Equipe técnica</h2>
      {tecnicos.length === 0 ? (
        <p className="mt-0.5 text-suave">
          Nenhum técnico ativo.{" "}
          <Link href="/admin/usuarios" className="font-semibold text-ligacao underline underline-offset-4">
            Cadastrar técnico
          </Link>
        </p>
      ) : (
        <>
          <p className="mt-0.5 text-suave">Quantos chamados estão com cada técnico.</p>
          <table className="mt-4 w-full">
            <thead className="text-nota text-suave">
              <tr>
                <th scope="col" className="pb-1.5 text-left font-semibold">
                  Técnico
                </th>
                <th scope="col" className="w-20 pb-1.5 text-right font-semibold">
                  Atendendo
                </th>
                <th scope="col" className="w-24 pb-1.5 text-right font-semibold">
                  Resolvidos
                </th>
              </tr>
            </thead>
            <tbody>
              {tecnicos.map((t) => (
                <tr key={t.id} className="border-t border-linha">
                  <td className="max-w-0 py-2.5 pr-3">
                    <span className="flex items-center gap-2.5 font-semibold">
                      <Avatar nome={t.nome} />
                      <span className="truncate">{t.nome}</span>
                    </span>
                  </td>
                  <td className="text-right font-semibold tabular-nums">{t.em_andamento}</td>
                  <td className="text-right text-texto-2 tabular-nums">{t.resolvidos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
