"use client";

import { ArrowRight, BarChart3, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { IconePrioridade, IconeStatus } from "@/components/icones";
import { BarraPagina, classesBotao, EstadoVazio, ErroApi, Painel, Skeleton } from "@/components/ui";
import type { Chamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import {
  codigo,
  idade,
  ORDEM_PRIORIDADE,
  ORDEM_STATUS,
  ordenarPorUrgencia,
  PRIORIDADE,
  STATUS,
} from "@/lib/format";
import { useAgora } from "@/lib/hooks";

export function PainelAdmin() {
  const { chamados, erro, carregando, recarregar } = useChamados();

  const barra = (
    <BarraPagina
      trilha={<span className="font-medium text-texto">Visão geral</span>}
      acoes={
        <Link href="/admin/chamados" className={classesBotao("secundario")}>
          Todos os chamados
          <ArrowRight className="size-3.5" />
        </Link>
      }
    />
  );

  if (erro && !chamados) {
    return (
      <>
        {barra}
        <ErroApi mensagem={erro.message} aoTentar={recarregar} />
      </>
    );
  }

  if (carregando || !chamados) {
    return (
      <>
        {barra}
        <div className="space-y-4 p-6">
          <Skeleton className="h-28 w-full rounded-xl" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-56 rounded-xl" />
            <Skeleton className="h-56 rounded-xl" />
          </div>
        </div>
      </>
    );
  }

  if (chamados.length === 0) {
    return (
      <>
        {barra}
        <EstadoVazio
          className="my-auto"
          icone={BarChart3}
          titulo="Ainda não há chamados"
          descricao="Os indicadores aparecem aqui assim que os clientes abrirem os primeiros chamados."
        />
      </>
    );
  }

  const total = chamados.length;
  const porStatus = Object.fromEntries(
    ORDEM_STATUS.map((s) => [s, chamados.filter((c) => c.status === s).length]),
  ) as Record<(typeof ORDEM_STATUS)[number], number>;
  const taxa = Math.round((porStatus.resolvido / total) * 100);
  const atencao = chamados.filter((c) => c.status !== "resolvido").sort(ordenarPorUrgencia).slice(0, 6);
  const altaParada = chamados.filter((c) => c.prioridade === "alta" && c.status === "aberto").length;

  return (
    <>
      {barra}
      <div className="mx-auto w-full max-w-6xl space-y-4 p-4 sm:p-6">
        {/* Indicadores em uma faixa só */}
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-linha bg-linha lg:grid-cols-4">
          <Indicador rotulo="Chamados" valor={total} legenda="no total" />
          <Indicador
            rotulo="Aguardando"
            valor={porStatus.aberto}
            legenda={altaParada > 0 ? `${altaParada} de alta prioridade` : "nenhum urgente"}
            alerta={altaParada > 0}
          />
          <Indicador rotulo="Em atendimento" valor={porStatus.em_andamento} legenda="com um técnico agora" />
          <Indicador rotulo="Taxa de resolução" valor={`${taxa}%`} legenda={`${porStatus.resolvido} ${porStatus.resolvido === 1 ? "resolvido" : "resolvidos"}`}>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-trilho">
              <div className="h-full rounded-full bg-sucesso transition-all duration-700" style={{ width: `${taxa}%` }} />
            </div>
          </Indicador>
        </div>

        <div className="grid gap-4 lg:grid-cols-5">
          {/* Precisam de atenção */}
          <Painel className="lg:col-span-3">
            <CabecalhoPainel
              titulo="Precisam de atenção"
              descricao="Pendentes, por prioridade e tempo de espera"
            />
            {atencao.length === 0 ? (
              <p className="flex items-center gap-2 px-5 pb-6 text-[13px] text-suave">
                <CheckCircle2 className="size-4 text-sucesso" />
                Nada pendente. Todos os chamados foram resolvidos.
              </p>
            ) : (
              <ListaAtencao chamados={atencao} />
            )}
          </Painel>

          {/* Distribuição */}
          <Painel className="lg:col-span-2">
            <CabecalhoPainel titulo="Distribuição" descricao="Por status e por prioridade" />
            <div className="space-y-6 px-5 pb-5">
              <div>
                <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
                  {ORDEM_STATUS.map((s) =>
                    porStatus[s] > 0 ? (
                      <div
                        key={s}
                        className={`h-full first:rounded-l-full last:rounded-r-full ${STATUS[s].barra}`}
                        style={{ width: `${(porStatus[s] / total) * 100}%` }}
                      />
                    ) : null,
                  )}
                </div>
                <ul className="mt-4 space-y-2">
                  {ORDEM_STATUS.map((s) => (
                    <li key={s} className="flex items-center gap-2.5 text-[13px]">
                      <IconeStatus status={s} />
                      <span className="flex-1 text-texto-2">{STATUS[s].rotulo}</span>
                      <span className="text-texto tabular-nums">{porStatus[s]}</span>
                      <span className="w-10 text-right text-xs text-apagado tabular-nums">
                        {Math.round((porStatus[s] / total) * 100)}%
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-linha pt-5">
                <ul className="space-y-3">
                  {ORDEM_PRIORIDADE.map((p) => {
                    const n = chamados.filter((c) => c.prioridade === p).length;
                    return (
                      <li key={p} className="text-[13px]">
                        <div className="mb-1.5 flex items-center gap-2.5">
                          <IconePrioridade prioridade={p} />
                          <span className="flex-1 text-texto-2">{PRIORIDADE[p].rotulo}</span>
                          <span className="text-texto tabular-nums">{n}</span>
                        </div>
                        <div className="h-1 overflow-hidden rounded-full bg-trilho">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${PRIORIDADE[p].barra}`}
                            style={{ width: `${(n / total) * 100}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </Painel>
        </div>

        <Relatorio chamados={chamados} />
      </div>
    </>
  );
}

function Indicador({
  rotulo,
  valor,
  legenda,
  alerta = false,
  children,
}: {
  rotulo: string;
  valor: number | string;
  legenda: string;
  alerta?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-painel p-5">
      <p className="text-xs text-suave">{rotulo}</p>
      <p className="mt-1.5 text-3xl font-semibold tracking-tight text-texto tabular-nums">{valor}</p>
      <p className={alerta ? "mt-1 text-xs text-alerta" : "mt-1 text-xs text-apagado"}>{legenda}</p>
      {children}
    </div>
  );
}

function CabecalhoPainel({ titulo, descricao }: { titulo: string; descricao: string }) {
  return (
    <div className="px-5 pt-4 pb-3">
      <h2 className="text-[13px] font-medium text-texto">{titulo}</h2>
      <p className="text-xs text-apagado">{descricao}</p>
    </div>
  );
}

function ListaAtencao({ chamados }: { chamados: Chamado[] }) {
  const agora = useAgora();
  return (
    <ul className="border-t border-linha">
      {chamados.map((c) => (
        <li key={c.id} className="border-b border-linha-suave last:border-0">
          <Link href={`/chamados/${c.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-hover/40">
            <IconePrioridade prioridade={c.prioridade} />
            <span className="w-11 shrink-0 font-mono text-xs text-apagado">{codigo(c.id)}</span>
            <span className="min-w-0 flex-1 truncate text-[13px] text-texto">{c.titulo}</span>
            <IconeStatus status={c.status} />
            <span className="w-10 text-right text-xs text-apagado tabular-nums">{idade(c.criado_em, agora)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Tabela cruzada prioridade × status: o relatório do administrador. */
function Relatorio({ chamados }: { chamados: Chamado[] }) {
  return (
    <Painel className="overflow-hidden">
      <CabecalhoPainel titulo="Relatório" descricao="Quantidade de chamados por prioridade e status" />
      <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead className="border-y border-linha text-left text-xs text-apagado">
            <tr>
              <th className="px-5 py-2.5 font-medium">Prioridade</th>
              {ORDEM_STATUS.map((s) => (
                <th key={s} className="px-5 py-2.5 text-right font-medium">
                  <span className="inline-flex items-center gap-1.5">
                    <IconeStatus status={s} className="size-3" />
                    {STATUS[s].rotulo}
                  </span>
                </th>
              ))}
              <th className="px-5 py-2.5 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {ORDEM_PRIORIDADE.map((p) => {
              const linha = chamados.filter((c) => c.prioridade === p);
              return (
                <tr key={p} className="border-b border-linha-suave">
                  <td className="px-5 py-2.5">
                    <span className="inline-flex items-center gap-2 text-texto-2">
                      <IconePrioridade prioridade={p} />
                      {PRIORIDADE[p].rotulo}
                    </span>
                  </td>
                  {ORDEM_STATUS.map((s) => {
                    const n = linha.filter((c) => c.status === s).length;
                    return (
                      <td key={s} className={n ? "px-5 py-2.5 text-right text-texto tabular-nums" : "px-5 py-2.5 text-right text-apagado tabular-nums"}>
                        {n || "–"}
                      </td>
                    );
                  })}
                  <td className="px-5 py-2.5 text-right font-medium text-texto tabular-nums">{linha.length}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot className="text-texto">
            <tr>
              <td className="px-5 py-2.5 font-medium">Total</td>
              {ORDEM_STATUS.map((s) => (
                <td key={s} className="px-5 py-2.5 text-right font-medium tabular-nums">
                  {chamados.filter((c) => c.status === s).length}
                </td>
              ))}
              <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{chamados.length}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Painel>
  );
}
