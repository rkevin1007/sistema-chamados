"use client";

import clsx from "clsx";
import { CircleCheck, Star } from "lucide-react";
import Link from "next/link";
import type { Chamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { CATEGORIA, codigo, formatarDia, formatarHora } from "@/lib/format";
import { useUsuario } from "@/lib/sessao";
import { Folha } from "./ui";

/**
 * Chamados resolvidos, agrupados pelo dia em que terminaram, do mais recente para o mais antigo.
 * É consulta, então são linhas compactas em vez de cartões.
 */
export function ListaPorDia({ chamados, link }: { chamados: Chamado[]; link: (c: Chamado) => string }) {
  const lista = [...chamados].sort((a, b) => Date.parse(b.atualizado_em) - Date.parse(a.atualizado_em));
  const dias = [...new Set(lista.map((c) => formatarDia(c.atualizado_em)))];
  return (
    <div className="space-y-6">
      {dias.map((dia) => (
        <section key={dia}>
          <h2 className="mb-2.5 font-bold">{dia}</h2>
          <Folha className="overflow-hidden">
            <ul className="divide-y divide-linha">
              {lista
                .filter((c) => formatarDia(c.atualizado_em) === dia)
                .map((c) => (
                  <Linha key={c.id} chamado={c} href={link(c)} />
                ))}
            </ul>
          </Folha>
        </section>
      ))}
    </div>
  );
}

function Linha({ chamado, href }: { chamado: Chamado; href: string }) {
  const { destaque } = useChamados();
  // O cliente já sabe que o chamado é dele: só o técnico interessa.
  const souCliente = useUsuario()?.perfil === "cliente";
  const tecnico = chamado.tecnico?.nome ?? "Sem técnico";
  return (
    <li>
      <Link
        href={href}
        className={clsx(
          "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-3.5 transition-colors -outline-offset-2 hover:bg-hover",
          souCliente ? "md:grid-cols-[auto_minmax(0,1fr)_12rem_auto]" : "xl:grid-cols-[auto_minmax(0,1fr)_12rem_12rem_auto]",
          destaque === chamado.id && "animate-brilho",
        )}
      >
        <CircleCheck className="size-5 text-sucesso" aria-hidden />
        <span className="min-w-0">
          <span className="flex items-baseline gap-2">
            <span className="line-clamp-2 font-semibold wrap-anywhere">{chamado.titulo}</span>
            {chamado.nota ? (
              <span className="flex shrink-0 items-center gap-1 self-center text-nota font-semibold text-ligacao">
                <Star className="size-3.5 fill-current" aria-hidden />
                <span className="sr-only">Nota </span>
                {chamado.nota}
              </span>
            ) : (
              souCliente && <span className="shrink-0 text-nota font-semibold text-ligacao">Dar nota</span>
            )}
          </span>
          <span className="mt-0.5 block text-nota text-suave">
            {codigo(chamado.id)}, {CATEGORIA[chamado.categoria].rotulo.toLowerCase()}
            <span className={souCliente ? "md:hidden" : "xl:hidden"}>, {souCliente ? tecnico : chamado.cliente.nome}</span>
          </span>
        </span>
        {!souCliente && <Coluna rotulo="Cliente" valor={chamado.cliente.nome} className="max-xl:hidden" />}
        <Coluna rotulo="Técnico" valor={tecnico} className={souCliente ? "max-md:hidden" : "max-xl:hidden"} />
        <time dateTime={chamado.atualizado_em} className="text-suave tabular-nums">
          {formatarHora(chamado.atualizado_em)}
        </time>
      </Link>
    </li>
  );
}

function Coluna({ rotulo, valor, className }: { rotulo: string; valor: string; className: string }) {
  return (
    <span className={clsx("min-w-0 text-nota", className)}>
      <span className="block text-suave">{rotulo}</span>
      <span className="block truncate font-medium">{valor}</span>
    </span>
  );
}
