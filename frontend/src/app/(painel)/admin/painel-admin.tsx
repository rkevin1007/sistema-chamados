"use client";

import clsx from "clsx";
import { AlarmClock, ChartNoAxesColumn, ChevronRight, CircleCheckBig, Hourglass, MessagesSquare, Star, Timer, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { CartaoChamado, GradeCartoes } from "@/components/cartao-chamado";
import { IconePrioridade } from "@/components/icones";
import { Avatar } from "@/components/pessoa";
import { Grupo } from "@/components/tela-chamados";
import { CabecalhoPagina, ErroApi, EstadoVazio, Pagina, Skeleton } from "@/components/ui";
import { api, ApiError, type Indicadores, type Prioridade, type StatusChamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { ETAPAS, etapaDe, linkDaEtapa } from "@/lib/etapas";
import { ORDEM_PRIORIDADE, ORDEM_STATUS, ordenarPorUrgencia, PRIORIDADE, STATUS } from "@/lib/format";
import { useAtualizacaoAutomatica } from "@/lib/hooks";
import { useUsuario } from "@/lib/sessao";

const MAXIMO_DE_CARTOES = 6;

const contar = (n: number, singular: string, plural: string) => `${n} ${n === 1 ? singular : plural}`;

function formatarHoras(horas: number | null) {
  if (horas === null) return "sem dados";
  if (horas < 1) return contar(Math.max(1, Math.round(horas * 60)), "minuto", "minutos");
  if (horas < 48) return `${horas.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} horas`;
  return contar(Math.round(horas / 24), "dia", "dias");
}

/** "4,5". null = ninguém avaliou. */
const formatarNota = (nota: number | null) => nota?.toLocaleString("pt-BR", { minimumFractionDigits: 1 }) ?? null;

/** A situação de hoje em uma frase: é a primeira coisa que o administrador precisa saber. */
function resumo(dados: Indicadores) {
  if (dados.vencidos > 0) {
    return dados.vencidos === 1 ? "1 chamado passou do prazo" : `${dados.vencidos} chamados passaram do prazo`;
  }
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
  const { chamados, destaque } = useChamados();
  const usuario = useUsuario();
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
        <Skeleton className="h-36 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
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

  const aguardando = (chamados ?? []).filter((c) => etapaDe(c, usuario) === "aguardando").sort(ordenarPorUrgencia);
  const urgentes = aguardando.filter((c) => c.prioridade === "alta").length;
  // Aguardando com técnico = reaberto: já tem dono, falta só recomeçar.
  const reabertos = Math.max(0, dados.por_status.aberto - dados.sem_tecnico);

  return (
    <Pagina className="max-w-none!">
      <CabecalhoPagina titulo={resumo(dados)} descricao="Situação de agora. Os números se atualizam sozinhos." />

      <ul className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        <Numero
          icone={Hourglass}
          rotulo="Aguardando"
          valor={dados.sem_tecnico}
          detalhe={urgentes ? contar(urgentes, "urgente", "urgentes") : "nenhum urgente"}
          alerta={urgentes > 0}
          href={ETAPAS.aguardando.href}
        />
        <Numero
          icone={MessagesSquare}
          rotulo="Em atendimento"
          valor={dados.por_status.em_andamento}
          detalhe={reabertos ? `e ${contar(reabertos, "reaberto", "reabertos")} para recomeçar` : "com os técnicos"}
          href="/admin/chamados?status=em_andamento"
        />
        <Numero
          icone={CircleCheckBig}
          rotulo="Resolvidos"
          valor={dados.por_status.resolvido}
          detalhe={`${Math.round(dados.taxa_resolucao)}% de ${contar(dados.total, "chamado", "chamados")}`}
          href="/admin/chamados?status=resolvido"
        />
        <Numero
          icone={AlarmClock}
          rotulo="Fora do prazo"
          valor={dados.vencidos}
          detalhe={
            dados.resolvidos_no_prazo === null
              ? "nenhum resolvido ainda"
              : `${Math.round(dados.resolvidos_no_prazo)}% resolvidos no prazo`
          }
          alerta={dados.vencidos > 0}
          href="/admin/chamados?status=vencidos"
        />
        <Numero
          icone={Timer}
          rotulo="Tempo médio"
          valor={formatarHoras(dados.tempo_medio_resolucao_horas)}
          detalhe="da abertura à solução"
        />
        <Numero
          icone={Star}
          rotulo="Nota dos clientes"
          valor={formatarNota(dados.nota_media) ?? "sem dados"}
          detalhe={dados.avaliacoes ? `de 5, em ${contar(dados.avaliacoes, "avaliação", "avaliações")}` : "nenhuma avaliação ainda"}
        />
      </ul>

      <div className="mt-9 space-y-9">
        <Grupo
          titulo="Precisam de um técnico"
          quantidade={dados.sem_tecnico}
          descricao={dados.sem_tecnico > 0 ? "Os mais urgentes primeiro." : "Todos os clientes já estão sendo atendidos."}
        >
          <GradeCartoes>
            {aguardando.slice(0, MAXIMO_DE_CARTOES).map((c) => (
              <CartaoChamado key={c.id} chamado={c} href={linkDaEtapa(c)} chamada="Ver chamado" destacado={destaque === c.id} />
            ))}
          </GradeCartoes>
          {dados.sem_tecnico > MAXIMO_DE_CARTOES && (
            <Link
              href={ETAPAS.aguardando.href}
              className="mt-3 -ml-2 inline-flex h-10 items-center gap-1 rounded-lg px-2 font-semibold text-ligacao hover:bg-hover"
            >
              Ver todos os {dados.sem_tecnico}
              <ChevronRight className="size-4.5" aria-hidden />
            </Link>
          )}
        </Grupo>

        <div className="grid items-start gap-4 xl:grid-cols-2">
          <Equipe tecnicos={dados.tecnicos} />
          <Mapa dados={dados} />
        </div>
      </div>
    </Pagina>
  );
}

/** Um número do painel no formato dos cartões. Com href, o cartão inteiro abre esses chamados. */
function Numero({
  icone: Icone,
  rotulo,
  valor,
  detalhe,
  alerta = false,
  href,
}: {
  icone: LucideIcon;
  rotulo: string;
  valor: number | string;
  detalhe: string;
  alerta?: boolean;
  href?: string;
}) {
  const classe = "flex h-full flex-col rounded-2xl bg-folha p-4 sm:p-5";
  const conteudo = (
    <>
      <span className="flex gap-x-3 gap-y-2.5 max-sm:flex-col sm:items-center">
        <span
          aria-hidden
          className={clsx(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            alerta ? "bg-alerta-tinta text-alerta" : "bg-tinta text-ligacao",
          )}
        >
          <Icone className="size-5" />
        </span>
        <span className="min-w-0 flex-1 font-semibold text-texto-2">{rotulo}</span>
        {href && <ChevronRight className="size-4.5 text-suave max-sm:hidden" aria-hidden />}
      </span>
      <span className="mt-2 text-[1.625rem] sm:mt-4 sm:text-[2rem] leading-none font-bold tracking-tight">{valor}</span>
      <span className={clsx("mt-2", alerta ? "font-semibold text-alerta" : "text-suave")}>{detalhe}</span>
    </>
  );
  return (
    <li>
      {href ? (
        <Link
          href={href}
          className={clsx(classe, "transition-shadow hover:shadow-[0_12px_32px_-12px_var(--sombra)] dark:hover:bg-hover")}
        >
          {conteudo}
        </Link>
      ) : (
        <div className={classe}>{conteudo}</div>
      )}
    </li>
  );
}

/** \u00AD só vira hífen quando a palavra não cabe: no celular pequeno, "Aguar-dando". */
const COLUNA: Record<StatusChamado, string> = {
  aberto: "Aguar\u00ADdando",
  em_andamento: "Em atendi\u00ADmento",
  resolvido: "Resol\u00ADvido",
};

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
    <section className="min-w-0 rounded-2xl bg-folha p-5 sm:p-6">
      <h2 className="text-sub font-bold">Prioridade e situação</h2>
      <p className="mt-0.5 text-suave">Escolha um número para ver esses chamados.</p>
      <table className="mt-4 w-full table-fixed border-separate border-spacing-0.5">
        <thead className="text-nota text-suave">
          <tr>
            <th className="w-[19%] text-left font-semibold" scope="col">
              <span className="sr-only">Prioridade</span>
            </th>
            {ORDEM_STATUS.map((s) => (
              <th key={s} scope="col" className="pb-1.5 align-bottom font-semibold sm:px-1">
                {COLUNA[s]}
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
                  <span className="max-[26rem]:hidden">
                    <IconePrioridade prioridade={p} decorativo />
                  </span>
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
                      <span className={clsx(celula, "bg-fundo text-suave")}>0</span>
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
    <section className="min-w-0 rounded-2xl bg-folha p-5 sm:p-6">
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
          <p className="mt-0.5 text-suave">Chamados de cada técnico e a nota média dos clientes.</p>
          <table className="mt-4 w-full">
            <thead className="text-nota text-suave">
              <tr>
                <th scope="col" className="pb-1.5 text-left font-semibold">
                  Técnico
                </th>
                <th scope="col" className="w-17 pb-1.5 text-right font-semibold sm:w-20">
                  Atendendo
                </th>
                <th scope="col" className="w-19 pb-1.5 text-right font-semibold sm:w-24">
                  Resolvidos
                </th>
                <th scope="col" className="w-11 pb-1.5 text-right font-semibold sm:w-14">
                  Nota
                </th>
              </tr>
            </thead>
            <tbody>
              {tecnicos.map((t) => (
                <tr key={t.id} className="border-t border-linha">
                  <td className="max-w-0 py-2.5 pr-3">
                    <span className="flex items-center gap-2.5 font-semibold">
                      <Avatar nome={t.nome} className="bg-tinta text-ligacao max-sm:hidden" />
                      <span className="line-clamp-2 wrap-anywhere">{t.nome}</span>
                    </span>
                  </td>
                  <td className="text-right font-semibold tabular-nums">{t.em_andamento}</td>
                  <td className="text-right text-texto-2 tabular-nums">{t.resolvidos}</td>
                  <td className="text-right font-semibold tabular-nums">
                    {formatarNota(t.nota_media) ?? <span className="font-normal text-suave">sem</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </section>
  );
}
