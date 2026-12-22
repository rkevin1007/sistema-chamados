"use client";

import { CircleCheckBig, Hand } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CartaoChamado, GradeCartoes } from "@/components/cartao-chamado";
import { IconePrioridade } from "@/components/icones";
import { Botao } from "@/components/ui";
import { Grupo, TelaChamados } from "@/components/tela-chamados";
import type { Chamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { ETAPAS, etapaDe, linkDaEtapa } from "@/lib/etapas";
import { ORDEM_PRIORIDADE, ordenarPorUrgencia, PRIORIDADE } from "@/lib/format";
import { useUsuario } from "@/lib/sessao";

/** Chamados sem técnico, do mais urgente para o menos urgente. A tarefa aqui é uma só: assumir. */
export function Aguardando() {
  const { destaque } = useChamados();
  const usuario = useUsuario();
  return (
    <TelaChamados
      titulo={ETAPAS.aguardando.rotulo}
      filtro={(c) => etapaDe(c, usuario) === "aguardando"}
      descricao="Clientes que ainda não têm um técnico. Ao assumir, a conversa com o cliente abre na hora."
      vazio={{
        icone: CircleCheckBig,
        titulo: "Ninguém esperando",
        descricao: "Quando um cliente abrir um chamado, ele aparece aqui sozinho.",
      }}
    >
      {(chamados) => (
        <div className="space-y-9">
          {ORDEM_PRIORIDADE.map((p) => {
            const doGrupo = chamados.filter((c) => c.prioridade === p).sort(ordenarPorUrgencia);
            if (doGrupo.length === 0) return null;
            return (
              <Grupo
                key={p}
                icone={<IconePrioridade prioridade={p} decorativo />}
                titulo={`Prioridade ${PRIORIDADE[p].rotulo.toLowerCase()}`}
                quantidade={doGrupo.length}
                descricao={PRIORIDADE[p].descricao}
              >
                <GradeCartoes>
                  {doGrupo.map((c) => (
                    <CartaoChamado
                      key={c.id}
                      chamado={c}
                      href={linkDaEtapa(c)}
                      mostrarPrioridade={false}
                      destacado={destaque === c.id}
                      acao={<BotaoAssumir chamado={c} />}
                    />
                  ))}
                </GradeCartoes>
              </Grupo>
            );
          })}
        </div>
      )}
    </TelaChamados>
  );
}

/** Assume e já leva para a conversa, com o cursor no campo de resposta. */
function BotaoAssumir({ chamado }: { chamado: Chamado }) {
  const router = useRouter();
  const { assumir } = useChamados();
  const [enviando, setEnviando] = useState(false);
  return (
    <Botao
      carregando={enviando}
      aria-label={`Assumir: ${chamado.titulo}`}
      onClick={async () => {
        setEnviando(true);
        const assumido = await assumir(chamado);
        setEnviando(false);
        if (assumido) router.push(linkDaEtapa(assumido, "responder"));
      }}
    >
      {!enviando && <Hand className="size-4.5" aria-hidden />}
      Assumir
    </Botao>
  );
}
