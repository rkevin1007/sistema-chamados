"use client";

import { CalendarCheck } from "lucide-react";
import { CartaoChamado, GradeCartoes } from "@/components/cartao-chamado";
import { Grupo, TelaChamados } from "@/components/tela-chamados";
import type { Chamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { ETAPAS, etapaDe, linkDaEtapa } from "@/lib/etapas";
import { useUsuario } from "@/lib/sessao";
import { diaDaVisita, jaPassou } from "@/lib/visita";

const chave = (c: Chamado) => `${c.visita?.data} ${c.visita?.periodo}`; // "manha" vem antes de "tarde"

/** A agenda: visitas que o cliente já confirmou, por dia. O técnico vê as suas; o admin, as da equipe. */
export function Visitas() {
  const { destaque } = useChamados();
  const usuario = useUsuario();
  const ehAdmin = usuario?.perfil === "admin";

  function grupo(titulo: string, chamados: Chamado[], descricao?: string) {
    return (
      <Grupo key={titulo} titulo={titulo} quantidade={chamados.length} descricao={descricao}>
        <GradeCartoes>
          {chamados.map((c) => (
            <CartaoChamado
              key={c.id}
              chamado={c}
              href={linkDaEtapa(c)}
              chamada="Ver visita"
              destacado={destaque === c.id}
              mostrarTecnico={ehAdmin}
            />
          ))}
        </GradeCartoes>
      </Grupo>
    );
  }

  return (
    <TelaChamados
      titulo={ETAPAS.visitas.rotulo}
      filtro={(c) => etapaDe(c, usuario) === "visitas"}
      descricao={
        ehAdmin
          ? "A agenda da equipe: visitas que os clientes já confirmaram."
          : "Sua agenda: visitas que os clientes já confirmaram, com o endereço."
      }
      vazio={{
        icone: CalendarCheck,
        titulo: "Nenhuma visita marcada",
        descricao: ehAdmin
          ? "Quando um cliente confirmar uma visita, ela aparece aqui."
          : "Em um atendimento, use “Propor visita”. Quando o cliente confirmar, ela aparece aqui.",
      }}
    >
      {(chamados) => {
        const emOrdem = [...chamados].sort((a, b) => chave(a).localeCompare(chave(b)));
        const passadas = emOrdem.filter((c) => c.visita && jaPassou(c.visita));
        const proximas = emOrdem.filter((c) => !passadas.includes(c));
        const dias = [...new Set(proximas.map((c) => c.visita!.data))];
        return (
          <div className="space-y-9">
            {passadas.length > 0 &&
              grupo("O dia já passou", passadas, "Marque como resolvido ou combine outra data.")}
            {dias.map((dia) => grupo(diaDaVisita(dia), proximas.filter((c) => c.visita!.data === dia)))}
          </div>
        );
      }}
    </TelaChamados>
  );
}
