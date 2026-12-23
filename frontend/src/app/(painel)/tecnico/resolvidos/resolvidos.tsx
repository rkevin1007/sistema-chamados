"use client";

import { Archive } from "lucide-react";
import { useState } from "react";
import { ListaPorDia } from "@/components/lista-por-dia";
import { TelaChamados } from "@/components/tela-chamados";
import { Abas } from "@/components/ui";
import { ETAPAS, linkDaEtapa } from "@/lib/etapas";
import { useUsuario } from "@/lib/sessao";

type Quem = "meus" | "todos";

/** O que já terminou, por dia, com a opção de ver só os próprios ou os da equipe toda. */
export function Resolvidos() {
  const usuario = useUsuario();
  const [quem, setQuem] = useState<Quem>("meus");

  return (
    <TelaChamados
      titulo={ETAPAS.resolvidos.rotulo}
      filtro={(c) => c.status === "resolvido"}
      descricao="Atendimentos concluídos, com a conversa guardada para consulta."
      vazio={{
        icone: Archive,
        titulo: "Nenhum chamado resolvido",
        descricao: "Os atendimentos concluídos ficam guardados aqui.",
      }}
    >
      {(chamados) => {
        const meus = chamados.filter((c) => c.tecnico?.id === usuario?.id);
        const lista = quem === "meus" ? meus : chamados;
        return (
          <div className="max-w-5xl space-y-6">
            <Abas
              rotulo="De quem"
              ativa={quem}
              aoMudar={setQuem}
              abas={[
                { valor: "meus", rotulo: "Resolvidos por mim", total: meus.length },
                { valor: "todos", rotulo: "Toda a equipe", total: chamados.length },
              ]}
            />
            {lista.length === 0 && <p className="text-suave">Você ainda não resolveu nenhum chamado desta lista.</p>}
            <ListaPorDia chamados={lista} link={(c) => linkDaEtapa(c)} />
          </div>
        );
      }}
    </TelaChamados>
  );
}
