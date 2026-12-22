"use client";

import { ArrowRight, BarChart3, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { IconePrioridade, IconeStatus } from "@/components/icones";
import { Avatar } from "@/components/pessoa";
import { BarraPagina, classesBotao, EstadoVazio, ErroApi, Painel, Skeleton } from "@/components/ui";
import { api, ApiError, type Chamado, type Indicadores } from "@/lib/api";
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
import { useAgora, useAtualizacaoAutomatica } from "@/lib/hooks";

function formatarHoras(horas: number | null) {
  if (horas === null) return "—";
  if (horas < 1) return `${Math.max(1, Math.round(horas * 60))} min`;
  if (horas < 48) return `${horas.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h`;
  return `${Math.round(horas / 24)} d`;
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

  if (erro && !dados) {
    return (
      <>
        {barra}
        <ErroApi mensagem={erro.message} aoTentar={carregar} />
      </>
    );
  }

  if (!dados) {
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

  if (dados.total === 0) {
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

  const { total, por_status: porStatus, por_prioridade: porPrioridade } = dados;
  const atencao = (chamados ?? [])
    .filter((c) => c.status !== "resolvido")
    .sort(ordenarPorUrgencia)
    .slice(0, 6);

  return (
    <>
      {barra}
      <div className="mx-auto w-full max-w-6xl space-y-4 p-4 sm:p-6">
        {/* Indicadores em uma faixa só */}
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-linha bg-linha lg:grid-cols-4">
          <Indicador
            rotulo="Aguardando"
            valor={porStatus.aberto}
            legenda={
              dados.alta_prioridade_aguardando > 0
                ? `${dados.alta_prioridade_aguardando} de alta prioridade`
                : "nenhum urgente"
            }
            alerta={dados.alta_prioridade_aguardando > 0}
          />
          <Indicador
            rotulo="Em atendimento"
            valor={porStatus.em_andamento}
            legenda={(() => {
              const atendendo = dados.tecnicos.filter((t) => t.em_andamento > 0).length;
              return atendendo === 1 ? "com 1 técnico" : `com ${atendendo} técnicos`;
            })()}
          />
          <Indicador
            rotulo="Tempo médio de resolução"
            valor={formatarHoras(dados.tempo_medio_resolucao_horas)}
            legenda="da abertura até resolver"
          />
          <Indicador
            rotulo="Taxa de resolução"
            valor={`${Math.round(dados.taxa_resolucao)}%`}
            legenda={`${porStatus.resolvido} de ${total} ${total === 1 ? "chamado" : "chamados"}`}
          >
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-trilho">
              <div
                className="h-full rounded-full bg-sucesso transition-all duration-700"
                style={{ width: `${dados.taxa_resolucao}%` }}
              />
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
                  {ORDEM_PRIORIDADE.map((p) => (
                    <li key={p} className="text-[13px]">
                      <div className="mb-1.5 flex items-center gap-2.5">
                        <IconePrioridade prioridade={p} />
                        <span className="flex-1 text-texto-2">{PRIORIDADE[p].rotulo}</span>
                        <span className="text-texto tabular-nums">{porPrioridade[p]}</span>
                      </div>
                      <div className="h-1 overflow-hidden rounded-full bg-trilho">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${PRIORIDADE[p].barra}`}
                          style={{ width: `${(porPrioridade[p] / total) * 100}%` }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Painel>
        </div>

        <div className="grid gap-4 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <Relatorio dados={dados} />
          </div>
          <Painel className="lg:col-span-2">
            <CabecalhoPainel titulo="Equipe técnica" descricao="Chamados em atendimento e resolvidos" />
            {dados.tecnicos.length === 0 ? (
              <p className="px-5 pb-6 text-[13px] text-suave">
                Nenhum técnico ativo.{" "}
                <Link href="/admin/usuarios" className="text-destaque hover:underline">
                  Cadastrar técnico
                </Link>
              </p>
            ) : (
              <ul className="border-t border-linha">
                {dados.tecnicos.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center gap-3 border-b border-linha-suave px-5 py-2.5 text-[13px] last:border-0"
                  >
                    <Avatar usuario={{ nome: t.nome, perfil: "tecnico" }} tamanho="sm" />
                    <span className="min-w-0 flex-1 truncate text-texto-2">{t.nome}</span>
                    <span className="flex items-center gap-1 text-xs text-suave tabular-nums" title="Em atendimento">
                      <IconeStatus status="em_andamento" className="size-3" />
                      {t.em_andamento}
                    </span>
                    <span className="flex w-10 items-center justify-end gap-1 text-xs text-suave tabular-nums" title="Resolvidos">
                      <IconeStatus status="resolvido" className="size-3" />
                      {t.resolvidos}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Painel>
        </div>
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

/** Tabela cruzada prioridade × status: o relatório do administrador (vem pronto da API). */
function Relatorio({ dados }: { dados: Indicadores }) {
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
            {ORDEM_PRIORIDADE.map((p) => (
              <tr key={p} className="border-b border-linha-suave">
                <td className="px-5 py-2.5">
                  <span className="inline-flex items-center gap-2 text-texto-2">
                    <IconePrioridade prioridade={p} />
                    {PRIORIDADE[p].rotulo}
                  </span>
                </td>
                {ORDEM_STATUS.map((s) => {
                  const n = dados.matriz[p][s];
                  return (
                    <td
                      key={s}
                      className={
                        n
                          ? "px-5 py-2.5 text-right text-texto tabular-nums"
                          : "px-5 py-2.5 text-right text-apagado tabular-nums"
                      }
                    >
                      {n || "–"}
                    </td>
                  );
                })}
                <td className="px-5 py-2.5 text-right font-medium text-texto tabular-nums">
                  {dados.por_prioridade[p]}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="text-texto">
            <tr>
              <td className="px-5 py-2.5 font-medium">Total</td>
              {ORDEM_STATUS.map((s) => (
                <td key={s} className="px-5 py-2.5 text-right font-medium tabular-nums">
                  {dados.por_status[s]}
                </td>
              ))}
              <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{dados.total}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Painel>
  );
}
