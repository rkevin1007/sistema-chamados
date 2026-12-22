"use client";

import clsx from "clsx";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { Chamado } from "@/lib/api";
import { CATEGORIA, codigo, tempoDecorrido } from "@/lib/format";
import { useAgora } from "@/lib/hooks";
import { primeiroNome } from "@/lib/perfil";
import { avisoDeMensagens } from "@/lib/regras";
import { useUsuario } from "@/lib/sessao";
import { EtiquetaPrioridade, ICONE_CATEGORIA } from "./icones";
import { Pessoa } from "./pessoa";

/**
 * Cartão de um chamado, igual para a equipe e para o cliente. A ordem é sempre a mesma:
 * motivo e tempo, título, o que foi dito por último e, embaixo, a pessoa e a ação.
 * A pessoa é sempre a do outro lado: a equipe vê o cliente, e o cliente vê o técnico.
 * O cartão inteiro é clicável; um botão passado em `acao` funciona por cima dele.
 */
export function CartaoChamado({
  chamado,
  href,
  acao,
  chamada,
  destacado = false,
  mostrarPrioridade = true,
}: {
  chamado: Chamado;
  href: string;
  acao?: React.ReactNode;
  /** Texto que diz o que acontece ao abrir (ex.: Responder), quando não há um botão. */
  chamada?: string;
  destacado?: boolean;
  /** Desligue quando o título do grupo já diz a prioridade. */
  mostrarPrioridade?: boolean;
}) {
  const agora = useAgora();
  const usuario = useUsuario();
  const Icone = ICONE_CATEGORIA[chamado.categoria];
  const ultima = chamado.ultima_mensagem;
  const novas = avisoDeMensagens(chamado.nao_lidas);
  const souCliente = usuario?.perfil === "cliente";

  return (
    <li
      className={clsx(
        "relative flex flex-col rounded-2xl bg-folha p-5 transition-shadow",
        "hover:shadow-[0_12px_32px_-12px_var(--sombra)] dark:hover:bg-hover",
        "has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ligacao",
        destacado && "animate-brilho",
      )}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className={clsx(
            "flex size-10 shrink-0 items-center justify-center rounded-xl",
            chamado.prioridade === "alta" ? "bg-alerta-tinta text-alerta" : "bg-tinta text-ligacao",
          )}
        >
          <Icone className="size-5" />
        </span>
        <div className="min-w-0 flex-1 text-nota leading-tight">
          <p className="truncate font-semibold text-texto-2">{CATEGORIA[chamado.categoria].rotulo}</p>
          <p className="mt-0.5 truncate text-suave">
            {codigo(chamado.id)}, {tempoDecorrido(ultima?.criado_em ?? chamado.criado_em, agora)}
          </p>
        </div>
        {mostrarPrioridade && !souCliente && <EtiquetaPrioridade prioridade={chamado.prioridade} curta className="self-start" />}
      </div>

      <h3 className="mt-4 line-clamp-2 text-sub font-bold wrap-anywhere">
        <Link href={href} className="outline-none after:absolute after:inset-0 after:rounded-2xl">
          {chamado.titulo}
        </Link>
      </h3>
      <div className="mt-1.5 mb-5 flex items-start gap-3">
        <p className={clsx("line-clamp-2 min-w-0 flex-1 wrap-anywhere", novas ? "font-medium text-texto" : "text-texto-2")}>
          {ultima ? (
            <>
              <span className="font-semibold text-texto">
                {ultima.autor.id === usuario?.id ? "Você" : primeiroNome(ultima.autor.nome)}:
              </span>{" "}
              {ultima.texto}
            </>
          ) : (
            chamado.descricao
          )}
        </p>
        {novas && (
          <span className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-destaque px-1.5 text-nota font-bold text-white tabular-nums">
            <span aria-hidden>{chamado.nao_lidas}</span>
            <span className="sr-only">{novas}</span>
          </span>
        )}
      </div>

      <div className="mt-auto flex min-h-10 items-center justify-between gap-3">
        <Pessoa
          usuario={souCliente ? chamado.tecnico : chamado.cliente}
          vazio="Sem técnico ainda"
          className="font-medium"
        />
        {chamada && (
          <span aria-hidden className="flex shrink-0 items-center gap-0.5 font-semibold text-ligacao">
            {chamada}
            <ChevronRight className="size-4.5" />
          </span>
        )}
        {acao && <div className="relative shrink-0">{acao}</div>}
      </div>
    </li>
  );
}

/** Cartões lado a lado; a quantidade por linha depende do espaço. */
export function GradeCartoes({ children }: { children: React.ReactNode }) {
  return <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,21rem),1fr))] gap-4">{children}</ul>;
}
