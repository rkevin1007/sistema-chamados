"use client";

import { CircleCheck, Hand, PlayCircle, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { Chamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { podePreencherOrdem, proximaAcao, type Acao } from "@/lib/regras";
import { useUsuario } from "@/lib/sessao";
import { Botao } from "./ui";

function IconeAcao({ acao }: { acao: Acao }) {
  const classe = "size-4.5";
  if (acao.tipo === "assumir") return <Hand className={classe} aria-hidden />;
  if (acao.status === "em_andamento") return <PlayCircle className={classe} aria-hidden />;
  if (acao.status === "resolvido") return <CircleCheck className={classe} aria-hidden />;
  return <RotateCcw className={classe} aria-hidden />;
}

/**
 * Botão com o próximo passo: Assumir → Marcar como resolvido → (admin) Reabrir.
 * Resolver pede confirmação no próprio lugar, porque o técnico não consegue desfazer.
 */
export function BotaoProximoPasso({ chamado, aoMudar }: { chamado: Chamado; aoMudar: (c: Chamado) => void }) {
  const usuario = useUsuario();
  const { alterarStatus, assumir } = useChamados();
  const [confirmando, setConfirmando] = useState(false);
  // Guarda a ação em andamento: a lista já muda na hora, mas o botão só muda quando a API responde.
  const [enviando, setEnviando] = useState<Acao | null>(null);
  const acao = enviando ?? proximaAcao(chamado, usuario);
  if (!acao) return null;

  // No dia da visita, o passo principal é a ordem de serviço, que já resolve o chamado.
  const secundario = (acao.tipo === "status" && acao.status === "aberto") || podePreencherOrdem(chamado, usuario);
  const resolver = acao.tipo === "status" && acao.status === "resolvido";

  async function executar(acao: Acao) {
    setEnviando(acao);
    const atualizado =
      acao.tipo === "assumir" ? await assumir(chamado) : await alterarStatus(chamado, acao.status);
    setEnviando(null);
    setConfirmando(false);
    if (atualizado) aoMudar(atualizado);
  }

  if (resolver && confirmando) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-1 font-semibold">O problema foi resolvido?</p>
        <Botao tamanho="lg" autoFocus carregando={enviando !== null} onClick={() => void executar(acao)}>
          Sim, resolvido
        </Botao>
        <Botao tamanho="lg" variante="fantasma" disabled={enviando !== null} onClick={() => setConfirmando(false)}>
          Ainda não
        </Botao>
      </div>
    );
  }

  return (
    <Botao
      tamanho="lg"
      variante={secundario ? "secundario" : "primario"}
      carregando={enviando !== null}
      onClick={() => (resolver ? setConfirmando(true) : void executar(acao))}
    >
      {!enviando && <IconeAcao acao={acao} />}
      {acao.rotulo}
    </Botao>
  );
}
