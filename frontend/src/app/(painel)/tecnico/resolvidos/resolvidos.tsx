"use client";

import clsx from "clsx";
import { Archive, CircleCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Abas, Folha } from "@/components/ui";
import type { Chamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { linkDaEtapa } from "@/lib/etapas";
import { CATEGORIA, codigo, formatarDia, formatarHora } from "@/lib/format";
import { useUsuario } from "@/lib/sessao";
import { TelaEtapa } from "../tela-etapa";

type Quem = "meus" | "todos";

/** O que já terminou, por dia. É consulta, então são linhas compactas em vez de cartões. */
export function Resolvidos() {
  const usuario = useUsuario();
  const [quem, setQuem] = useState<Quem>("meus");

  return (
    <TelaEtapa
      etapa="resolvidos"
      descricao="Atendimentos concluídos, com a conversa guardada para consulta."
      vazio={{
        icone: Archive,
        titulo: "Nenhum chamado resolvido",
        descricao: "Os atendimentos concluídos ficam guardados aqui.",
      }}
    >
      {(chamados) => {
        const meus = chamados.filter((c) => c.tecnico?.id === usuario?.id);
        const lista = [...(quem === "meus" ? meus : chamados)].sort(
          (a, b) => Date.parse(b.atualizado_em) - Date.parse(a.atualizado_em),
        );
        const dias = [...new Set(lista.map((c) => formatarDia(c.atualizado_em)))];
        return (
          <div className="max-w-5xl">
            <Abas
              rotulo="De quem"
              ativa={quem}
              aoMudar={setQuem}
              abas={[
                { valor: "meus", rotulo: "Resolvidos por mim", total: meus.length },
                { valor: "todos", rotulo: "Toda a equipe", total: chamados.length },
              ]}
            />
            {lista.length === 0 && <p className="mt-6 text-suave">Você ainda não resolveu nenhum chamado desta lista.</p>}
            {dias.map((dia) => (
              <section key={dia} className="mt-6">
                <h2 className="mb-2.5 font-bold">{dia}</h2>
                <Folha className="overflow-hidden">
                  <ul className="divide-y divide-linha">
                    {lista
                      .filter((c) => formatarDia(c.atualizado_em) === dia)
                      .map((c) => (
                        <Linha key={c.id} chamado={c} />
                      ))}
                  </ul>
                </Folha>
              </section>
            ))}
          </div>
        );
      }}
    </TelaEtapa>
  );
}

function Linha({ chamado }: { chamado: Chamado }) {
  const { destaque } = useChamados();
  return (
    <li>
      <Link
        href={linkDaEtapa(chamado)}
        className={clsx(
          "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-4 px-5 py-3.5 transition-colors -outline-offset-2 hover:bg-hover",
          "md:grid-cols-[auto_minmax(0,1fr)_12rem_12rem_auto]",
          destaque === chamado.id && "animate-brilho",
        )}
      >
        <CircleCheck className="size-5 text-sucesso" aria-hidden />
        <span className="min-w-0">
          <span className="block truncate font-semibold">{chamado.titulo}</span>
          <span className="block truncate text-nota text-suave">
            {codigo(chamado.id)}, {CATEGORIA[chamado.categoria].rotulo.toLowerCase()}
            <span className="md:hidden">, {chamado.cliente.nome}</span>
          </span>
        </span>
        <span className="min-w-0 text-nota max-md:hidden">
          <span className="block text-suave">Cliente</span>
          <span className="block truncate font-medium">{chamado.cliente.nome}</span>
        </span>
        <span className="min-w-0 text-nota max-md:hidden">
          <span className="block text-suave">Técnico</span>
          <span className="block truncate font-medium">{chamado.tecnico?.nome ?? "Sem técnico"}</span>
        </span>
        <time dateTime={chamado.atualizado_em} className="text-suave tabular-nums">
          {formatarHora(chamado.atualizado_em)}
        </time>
      </Link>
    </li>
  );
}
