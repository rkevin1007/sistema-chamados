"use client";

import { Archive } from "lucide-react";
import { ListaPorDia } from "@/components/lista-por-dia";
import { TelaChamados } from "@/components/tela-chamados";
import { TELAS_CLIENTE } from "@/lib/etapas";

/** Os problemas do cliente que já foram resolvidos, com a conversa guardada. */
export function Resolvidos() {
  return (
    <TelaChamados
      titulo={TELAS_CLIENTE.resolvidos.rotulo}
      filtro={(c) => c.status === "resolvido"}
      descricao="Aqui ficam as conversas e as soluções. Se um problema voltar, abra um novo chamado."
      vazio={{
        icone: Archive,
        titulo: "Nada resolvido ainda",
        descricao: "Quando um chamado seu for resolvido, ele fica guardado aqui.",
      }}
    >
      {(chamados) => (
        <div className="max-w-5xl">
          <ListaPorDia chamados={chamados} link={(c) => `/chamados/${c.id}`} />
        </div>
      )}
    </TelaChamados>
  );
}
