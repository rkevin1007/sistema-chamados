"use client";

import { Users } from "lucide-react";
import { CartaoChamado, GradeCartoes } from "@/components/cartao-chamado";
import { Avatar } from "@/components/pessoa";
import { Grupo, TelaChamados } from "@/components/tela-chamados";
import type { UsuarioResumo } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { ETAPAS, etapaDe, linkDaEtapa } from "@/lib/etapas";
import { ordenarPorUrgencia } from "@/lib/format";
import { useUsuario } from "@/lib/sessao";

/** Quem está cuidando do quê: os atendimentos dos colegas, um grupo por pessoa. */
export function ComAEquipe() {
  const { destaque } = useChamados();
  const usuario = useUsuario();
  return (
    <TelaChamados
      titulo={ETAPAS.equipe.rotulo}
      filtro={(c) => etapaDe(c, usuario) === "equipe"}
      descricao="O que os outros técnicos estão atendendo. Você pode acompanhar as conversas."
      vazio={{
        icone: Users,
        titulo: "Nenhum colega em atendimento",
        descricao: "Os chamados assumidos por outros técnicos aparecem aqui.",
      }}
    >
      {(chamados) => {
        const tecnicos = new Map<number, UsuarioResumo>();
        for (const c of chamados) if (c.tecnico) tecnicos.set(c.tecnico.id, c.tecnico);
        const emOrdem = [...tecnicos.values()].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
        return (
          <div className="space-y-9">
            {emOrdem.map((t) => {
              const doTecnico = chamados.filter((c) => c.tecnico?.id === t.id).sort(ordenarPorUrgencia);
              return (
                <Grupo key={t.id} icone={<Avatar nome={t.nome} />} titulo={t.nome} quantidade={doTecnico.length}>
                  <GradeCartoes>
                    {doTecnico.map((c) => (
                      <CartaoChamado key={c.id} chamado={c} href={linkDaEtapa(c)} chamada="Acompanhar" destacado={destaque === c.id} />
                    ))}
                  </GradeCartoes>
                </Grupo>
              );
            })}
          </div>
        );
      }}
    </TelaChamados>
  );
}
