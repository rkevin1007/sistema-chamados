"use client";

import clsx from "clsx";
import { ChevronRight, Plus, Wifi } from "lucide-react";
import Link from "next/link";
import { useAcoes } from "@/components/app-shell";
import { IconePrioridade, IconeStatus } from "@/components/icones";
import { BarraPagina, Botao, EstadoVazio, ErroApi, EtapasMini, Skeleton, Tecla } from "@/components/ui";
import type { Chamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { codigo, STATUS, tempoDecorrido } from "@/lib/format";
import { useAgora } from "@/lib/hooks";
import { primeiroNome } from "@/lib/perfil";
import { useUsuario } from "@/lib/sessao";

export function MeusChamados() {
  const { chamados, erro, carregando, recarregar, destaque } = useChamados();
  const usuario = useUsuario();
  const { abrirNovoChamado } = useAcoes();

  // A API devolve só os chamados deste cliente: o filtro é feito no back-end.
  const meus = [...(chamados ?? [])].sort((a, b) => b.id - a.id);
  const emAberto = meus.filter((c) => c.status !== "resolvido");
  const resolvidos = meus.filter((c) => c.status === "resolvido");

  const botaoNovo = (
    <Botao onClick={abrirNovoChamado}>
      <Plus className="size-4" />
      Novo chamado
      <Tecla className="ml-0.5 border-white/20 bg-white/10 text-white/80">N</Tecla>
    </Botao>
  );

  return (
    <>
      <BarraPagina trilha={<span className="font-medium text-texto">Meus chamados</span>} acoes={meus.length > 0 && botaoNovo} />

      {erro && !chamados ? (
        <ErroApi mensagem={erro.message} aoTentar={recarregar} />
      ) : carregando ? (
        <div className="space-y-2 p-6">
          {[1, 2].map((n) => (
            <Skeleton key={n} className="h-16 w-full" />
          ))}
        </div>
      ) : meus.length === 0 ? (
        <EstadoVazio
          className="my-auto"
          icone={Wifi}
          titulo={`Tudo funcionando por aí${usuario ? `, ${primeiroNome(usuario.nome)}` : ""}?`}
          descricao="Se a sua internet tiver algum problema, abra um chamado. Você acompanha cada etapa do atendimento por aqui."
          acao={botaoNovo}
        />
      ) : (
        <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8 sm:px-6">
          <Secao titulo="Em atendimento" total={emAberto.length} vazio="Nenhum chamado em aberto.">
            {emAberto.map((c) => (
              <LinhaChamado key={c.id} chamado={c} destacado={destaque === c.id} />
            ))}
          </Secao>
          {resolvidos.length > 0 && (
            <Secao titulo="Resolvidos" total={resolvidos.length}>
              {resolvidos.map((c) => (
                <LinhaChamado key={c.id} chamado={c} destacado={destaque === c.id} />
              ))}
            </Secao>
          )}
        </div>
      )}
    </>
  );
}

function Secao({
  titulo,
  total,
  vazio,
  children,
}: {
  titulo: string;
  total: number;
  vazio?: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-2 flex items-center gap-2 px-1 text-xs font-medium text-suave">
        {titulo}
        <span className="text-apagado tabular-nums">{total}</span>
      </h2>
      {total === 0 ? (
        <p className="rounded-xl border border-dashed border-linha px-4 py-6 text-center text-[13px] text-apagado">
          {vazio}
        </p>
      ) : (
        <div className="divide-y divide-linha overflow-hidden rounded-xl border border-linha bg-elevado/30">
          {children}
        </div>
      )}
    </section>
  );
}

function LinhaChamado({ chamado, destacado }: { chamado: Chamado; destacado: boolean }) {
  const agora = useAgora();
  return (
    <Link
      href={`/chamados/${chamado.id}`}
      className={clsx(
        "group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-hover/50",
        destacado && "animate-brilho",
      )}
    >
      <IconeStatus status={chamado.status} className="size-4" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-texto">{chamado.titulo}</p>
        <p className="mt-0.5 flex items-center gap-2 text-xs text-suave">
          <span className="font-mono">{codigo(chamado.id)}</span>
          <span className="text-apagado">·</span>
          <IconePrioridade prioridade={chamado.prioridade} className="size-3" />
          <span>aberto {tempoDecorrido(chamado.criado_em, agora)}</span>
          {chamado.tecnico && (
            <>
              <span className="text-apagado">·</span>
              <span className="truncate max-sm:hidden">com {chamado.tecnico.nome}</span>
            </>
          )}
        </p>
      </div>
      <div className="hidden flex-col items-end gap-1.5 sm:flex">
        <span className={clsx("text-xs font-medium", STATUS[chamado.status].cor)}>
          {STATUS[chamado.status].rotulo}
        </span>
        <EtapasMini status={chamado.status} />
      </div>
      <ChevronRight className="size-4 text-apagado transition group-hover:translate-x-0.5 group-hover:text-suave" />
    </Link>
  );
}
