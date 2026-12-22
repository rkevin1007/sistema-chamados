"use client";

import { CartaoChamado, GradeCartoes } from "@/components/cartao-chamado";
import { Grupo, TelaChamados } from "@/components/tela-chamados";
import { CabecalhoPagina, Pagina } from "@/components/ui";
import type { Chamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { TELAS_CLIENTE, vezDoCliente } from "@/lib/etapas";
import { primeiroNome } from "@/lib/perfil";
import { useUsuario } from "@/lib/sessao";
import { EscolherMotivo } from "./problemas";

/** Os chamados em aberto do cliente, separados por quem precisa agir agora. */
export function MeusChamados() {
  const { chamados, destaque } = useChamados();
  const usuario = useUsuario();

  // Sem nada em aberto, a tela vira direto a pergunta: qual é o problema?
  if (chamados && !chamados.some((c) => c.status !== "resolvido")) {
    return (
      <Pagina className="max-w-[92rem]!">
        <CabecalhoPagina
          titulo={`Tudo certo por aí${usuario ? `, ${primeiroNome(usuario.nome)}` : ""}?`}
          descricao="Você não tem nenhum chamado em aberto. Se algo não estiver funcionando, escolha o motivo."
        />
        <div className="mt-7">
          <EscolherMotivo />
        </div>
      </Pagina>
    );
  }

  function cartoes(lista: Chamado[], chamada: string, alvo = "") {
    return (
      <GradeCartoes>
        {[...lista]
          .sort((a, b) => b.id - a.id)
          .map((c) => (
            <CartaoChamado
              key={c.id}
              chamado={c}
              href={`/chamados/${c.id}${alvo}`}
              chamada={chamada}
              destacado={destaque === c.id}
            />
          ))}
      </GradeCartoes>
    );
  }

  return (
    <TelaChamados
      titulo={TELAS_CLIENTE.abertos.rotulo}
      filtro={(c) => c.status !== "resolvido"}
      descricao="O que ainda está em aberto. Abra um cartão para conversar com o técnico."
      comBusca={false}
      vazio={null}
    >
      {(abertos) => {
        const suaVez = abertos.filter(vezDoCliente);
        const comTecnico = abertos.filter((c) => c.status === "em_andamento" && !vezDoCliente(c));
        const naFila = abertos.filter((c) => c.status === "aberto");
        return (
          <div className="space-y-9">
            {suaVez.length > 0 && (
              <Grupo titulo="Sua vez de responder" quantidade={suaVez.length} descricao="O técnico está esperando você.">
                {cartoes(suaVez, "Responder", "#responder")}
              </Grupo>
            )}
            {comTecnico.length > 0 && (
              <Grupo titulo="Com o técnico" quantidade={comTecnico.length} descricao="Já tem alguém cuidando. A resposta aparece aqui.">
                {cartoes(comTecnico, "Abrir conversa", "#conversa")}
              </Grupo>
            )}
            {naFila.length > 0 && (
              <Grupo titulo="Na fila" quantidade={naFila.length} descricao="Quando um técnico assumir, a conversa abre.">
                {cartoes(naFila, "Ver detalhes")}
              </Grupo>
            )}
          </div>
        );
      }}
    </TelaChamados>
  );
}
