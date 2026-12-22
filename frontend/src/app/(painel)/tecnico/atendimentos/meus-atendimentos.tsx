"use client";

import { MessagesSquare } from "lucide-react";
import Link from "next/link";
import { CartaoChamado, GradeCartoes } from "@/components/cartao-chamado";
import { classesBotao } from "@/components/ui";
import type { Chamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { ETAPAS, linkDaEtapa, vezDoTecnico } from "@/lib/etapas";
import { ordenarPorUrgencia } from "@/lib/format";
import { Grupo, TelaEtapa } from "../tela-etapa";

/** Os chamados de quem está logado, separados por quem precisa agir agora. */
export function MeusAtendimentos() {
  const { destaque } = useChamados();

  function cartoes(chamados: Chamado[], chamada: string, alvo?: "conversa" | "responder") {
    return (
      <GradeCartoes>
        {[...chamados].sort(ordenarPorUrgencia).map((c) => (
          <CartaoChamado key={c.id} chamado={c} href={linkDaEtapa(c, alvo)} chamada={chamada} destacado={destaque === c.id} />
        ))}
      </GradeCartoes>
    );
  }

  return (
    <TelaEtapa
      etapa="meus"
      descricao="Os chamados que você assumiu. Abra um cartão para conversar ou marcar como resolvido."
      vazio={{
        icone: MessagesSquare,
        titulo: "Nenhum atendimento com você",
        descricao: "Assuma um chamado que está aguardando para começar.",
        acao: (
          <Link href={ETAPAS.aguardando.href} className={classesBotao()}>
            Ver quem está aguardando
          </Link>
        ),
      }}
    >
      {(chamados) => {
        const reabertos = chamados.filter((c) => c.status === "aberto");
        const abertos = chamados.filter((c) => c.status === "em_andamento");
        const suaVez = abertos.filter(vezDoTecnico);
        const esperando = abertos.filter((c) => !vezDoTecnico(c));
        return (
          <div className="space-y-9">
            {reabertos.length > 0 && (
              <Grupo titulo="Reabertos" quantidade={reabertos.length} descricao="Voltaram para você. Inicie o atendimento de novo.">
                {cartoes(reabertos, "Abrir chamado")}
              </Grupo>
            )}
            {suaVez.length > 0 && (
              <Grupo titulo="Sua vez de responder" quantidade={suaVez.length} descricao="O cliente está esperando você.">
                {cartoes(suaVez, "Responder", "responder")}
              </Grupo>
            )}
            {esperando.length > 0 && (
              <Grupo titulo="Esperando o cliente" quantidade={esperando.length} descricao="Você já respondeu.">
                {cartoes(esperando, "Abrir conversa", "conversa")}
              </Grupo>
            )}
          </div>
        );
      }}
    </TelaEtapa>
  );
}
