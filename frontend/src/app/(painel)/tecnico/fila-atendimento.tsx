"use client";

import clsx from "clsx";
import { ChevronDown, PartyPopper, SearchX } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CampoBusca, FiltroPrioridade } from "@/components/filtros";
import { IconePrioridade, IconeStatus } from "@/components/icones";
import { BotaoProximoPasso, MenuStatus } from "@/components/menu-status";
import { Avatar } from "@/components/pessoa";
import { BarraPagina, EstadoVazio, ErroApi, Skeleton } from "@/components/ui";
import type { Chamado, Prioridade, StatusChamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { codigo, idade, ORDEM_STATUS, ordenarPorUrgencia, STATUS } from "@/lib/format";
import { useAgora } from "@/lib/hooks";
import { useUsuario } from "@/lib/sessao";

/**
 * Fila do técnico: chamados agrupados por status, como um quadro.
 * Quando o status muda, o chamado passa de um grupo para o outro e a linha pisca,
 * então dá para ver para onde ele foi.
 */
export function FilaAtendimento() {
  const { chamados, erro, carregando, recarregar, destaque } = useChamados();
  const usuario = useUsuario();
  const [soMeus, setSoMeus] = useState(false);
  const [prioridade, setPrioridade] = useState<Prioridade | "todas">("todas");
  const [busca, setBusca] = useState("");
  const [mostrarResolvidos, setMostrarResolvidos] = useState(false);

  const lista = chamados ?? [];
  const termo = busca.trim().toLowerCase();
  const filtrados = lista
    .filter((c) => !soMeus || c.tecnico?.id === usuario?.id)
    .filter((c) => prioridade === "todas" || c.prioridade === prioridade)
    .filter(
      (c) =>
        !termo ||
        c.titulo.toLowerCase().includes(termo) ||
        c.descricao.toLowerCase().includes(termo) ||
        codigo(c.id).toLowerCase().includes(termo),
    )
    .sort(ordenarPorUrgencia);

  const pendentes = lista.filter((c) => c.status !== "resolvido").length;
  const filtrando = soMeus || prioridade !== "todas" || termo !== "";

  return (
    <>
      <BarraPagina
        trilha={
          <>
            <span className="font-medium text-texto">Fila de atendimento</span>
            {!carregando && (
              <span className="text-suave">
                · {pendentes} {pendentes === 1 ? "pendente" : "pendentes"}
              </span>
            )}
          </>
        }
      />

      {/* Filtros */}
      <div className="flex flex-col gap-2 border-b border-linha px-4 py-2.5 sm:flex-row sm:items-center sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSoMeus((v) => !v)}
            aria-pressed={soMeus}
            className={clsx(
              "inline-flex h-7 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium transition",
              soMeus
                ? "border-destaque/40 bg-destaque/10 text-destaque"
                : "border-linha text-suave hover:bg-hover hover:text-texto-2",
            )}
          >
            {usuario && <Avatar usuario={usuario} tamanho="xs" />}
            Só os meus
          </button>
          <FiltroPrioridade valor={prioridade} aoMudar={setPrioridade} />
        </div>
        <div className="hidden flex-1 sm:block" />
        <p className="hidden text-xs text-apagado xl:block">Ordenado por prioridade e tempo de espera</p>
        <CampoBusca valor={busca} aoMudar={setBusca} />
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
          icone={PartyPopper}
          titulo="Fila vazia"
          descricao="Nenhum chamado aberto ainda. Os novos chamados dos clientes aparecem aqui automaticamente."
        />
      ) : filtrados.length === 0 && filtrando ? (
        <EstadoVazio
          className="my-auto"
          icone={SearchX}
          titulo="Nenhum chamado com esses filtros"
          descricao="Tente outra prioridade ou outro termo."
        />
      ) : (
        <div className="pb-10">
          {ORDEM_STATUS.map((status) => {
            const doGrupo = filtrados.filter((c) => c.status === status);
            const recolhido = status === "resolvido" && !mostrarResolvidos;
            return (
              <Grupo
                key={status}
                status={status}
                total={doGrupo.length}
                recolhido={recolhido}
                aoAlternar={status === "resolvido" ? () => setMostrarResolvidos((v) => !v) : undefined}
              >
                {!recolhido &&
                  (doGrupo.length === 0 ? (
                    <p className="px-4 py-3 pl-11 text-xs text-apagado sm:px-6 sm:pl-12">
                      {status === "aberto" ? "Ninguém aguardando. Bom trabalho!" : "Nenhum chamado aqui."}
                    </p>
                  ) : (
                    doGrupo.map((c) => <Linha key={c.id} chamado={c} destacado={destaque === c.id} />)
                  ))}
              </Grupo>
            );
          })}
        </div>
      )}
    </>
  );
}

function Grupo({
  status,
  total,
  recolhido,
  aoAlternar,
  children,
}: {
  status: StatusChamado;
  total: number;
  recolhido: boolean;
  aoAlternar?: () => void;
  children: React.ReactNode;
}) {
  const conteudo = (
    <>
      <IconeStatus status={status} />
      <span className="font-medium text-texto-2">{STATUS[status].rotulo}</span>
      <span className="text-apagado tabular-nums">{total}</span>
      {aoAlternar && (
        <span className="ml-auto flex items-center gap-1 text-apagado">
          {recolhido ? "Mostrar" : "Esconder"}
          <ChevronDown className={clsx("size-3.5 transition", !recolhido && "rotate-180")} />
        </span>
      )}
    </>
  );
  const classe =
    "flex h-9 w-full items-center gap-2.5 border-b border-linha bg-elevado/40 px-4 text-xs sm:px-6";

  return (
    <section>
      {aoAlternar ? (
        <button onClick={aoAlternar} className={clsx(classe, "hover:bg-elevado/70")} aria-expanded={!recolhido}>
          {conteudo}
        </button>
      ) : (
        <h2 className={classe}>{conteudo}</h2>
      )}
      {children}
    </section>
  );
}

function Linha({ chamado, destacado }: { chamado: Chamado; destacado: boolean }) {
  const agora = useAgora();
  return (
    <div
      className={clsx(
        "group flex items-center gap-3 border-b border-linha-suave px-4 transition-colors hover:bg-hover/40 sm:px-6",
        destacado && "animate-brilho",
      )}
    >
      <MenuStatus chamado={chamado} alinhar="esquerda" className="-ml-1.5" />
      <IconePrioridade prioridade={chamado.prioridade} />
      <span className="hidden w-12 shrink-0 font-mono text-xs text-apagado sm:block">{codigo(chamado.id)}</span>
      <Link
        href={`/chamados/${chamado.id}`}
        className="flex min-w-0 flex-1 items-baseline gap-3 overflow-hidden py-3"
      >
        <span className="max-w-full shrink-0 truncate text-[13px] font-medium text-texto">
          {chamado.titulo}
        </span>
        <span className="hidden min-w-0 truncate text-xs text-apagado md:block">{chamado.descricao}</span>
      </Link>
      <span
        className="hidden w-28 shrink-0 items-center gap-1.5 truncate text-xs text-suave lg:flex"
        title={chamado.tecnico ? `Responsável: ${chamado.tecnico.nome}` : "Ninguém assumiu ainda"}
      >
        {chamado.tecnico ? (
          <>
            <Avatar usuario={chamado.tecnico} tamanho="xs" />
            <span className="truncate">{chamado.tecnico.nome}</span>
          </>
        ) : (
          <span className="text-apagado">Sem técnico</span>
        )}
      </span>
      <span className="w-10 shrink-0 text-right text-xs text-apagado tabular-nums" title="Tempo desde a abertura">
        {idade(chamado.criado_em, agora)}
      </span>
      <span className="flex w-24 shrink-0 justify-end max-sm:hidden">
        <BotaoProximoPasso chamado={chamado} tamanho="sm" curto className="w-24" />
      </span>
    </div>
  );
}
