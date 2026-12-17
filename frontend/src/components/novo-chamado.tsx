"use client";

import clsx from "clsx";
import { Gauge, Lightbulb, WifiOff, Wrench, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, ApiError, type Prioridade } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { codigo, ORDEM_PRIORIDADE, PRIORIDADE } from "@/lib/format";
import { registrarMeuChamado } from "@/lib/perfil";
import { IconePrioridade } from "./icones";
import { useToast } from "./toast";
import { Botao, Tecla } from "./ui";

/** Atalhos com os problemas mais comuns. Preenchem título e prioridade. */
const SUGESTOES: { titulo: string; prioridade: Prioridade; icone: typeof WifiOff }[] = [
  { titulo: "Estou sem internet", prioridade: "alta", icone: WifiOff },
  { titulo: "Internet lenta", prioridade: "media", icone: Gauge },
  { titulo: "Agendar visita técnica", prioridade: "baixa", icone: Wrench },
];

/** Janela para o cliente abrir um chamado (atalho N). */
export function NovoChamado({ aoFechar }: { aoFechar: () => void }) {
  const router = useRouter();
  const notificar = useToast();
  const { adicionar } = useChamados();

  const [titulo, setTitulo] = useState("");
  const [descricao, setDescricao] = useState("");
  const [prioridade, setPrioridade] = useState<Prioridade>("media");
  const [tentouEnviar, setTentouEnviar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);

  const erroTitulo = titulo.trim().length < 5 ? "Escreva um título com pelo menos 5 letras." : null;
  const erroDescricao =
    descricao.trim().length < 10 ? "Conte um pouco mais: desde quando acontece, o que já tentou." : null;

  async function enviar() {
    setTentouEnviar(true);
    if (erroTitulo || erroDescricao || enviando) return;

    setEnviando(true);
    setErroEnvio(null);
    try {
      const chamado = await api.abrirChamado({
        titulo: titulo.trim(),
        descricao: descricao.trim(),
        prioridade,
      });
      registrarMeuChamado(chamado);
      adicionar(chamado);
      notificar({
        tipo: "sucesso",
        titulo: `Chamado ${codigo(chamado.id)} aberto`,
        descricao: "A equipe técnica já vê seu chamado na fila.",
      });
      aoFechar();
      router.push(`/chamados/${chamado.id}`);
    } catch (err) {
      setErroEnvio(err instanceof ApiError ? err.message : "Erro inesperado ao abrir o chamado.");
      setEnviando(false);
    }
  }

  function aoTeclar(e: React.KeyboardEvent) {
    if (e.key === "Escape") aoFechar();
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void enviar();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-4 py-[8vh]">
      <div className="fixed inset-0 bg-veu backdrop-blur-[2px]" onClick={aoFechar} />
      <form
        role="dialog"
        aria-label="Novo chamado"
        onKeyDown={aoTeclar}
        onSubmit={(e) => {
          e.preventDefault();
          void enviar();
        }}
        noValidate
        className="animate-surgir relative w-full max-w-2xl rounded-xl border border-linha bg-elevado shadow-2xl shadow-sombra"
      >
        {/* Topo */}
        <div className="flex items-center gap-2 px-5 pt-4 text-xs text-suave">
          <span className="rounded border border-linha bg-fundo/60 px-1.5 py-0.5 font-medium text-texto-2">
            Suporte
          </span>
          <span>›</span>
          <span>Novo chamado</span>
          <button
            type="button"
            onClick={aoFechar}
            className="ml-auto rounded-md p-1 text-apagado hover:bg-hover hover:text-texto"
            aria-label="Fechar"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Campos sem borda, como um documento */}
        <div className="px-5 pt-3">
          <input
            autoFocus
            value={titulo}
            maxLength={100}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Qual é o problema?"
            aria-label="Título"
            className="w-full bg-transparent text-xl font-semibold tracking-tight text-texto placeholder:text-apagado focus:outline-none"
          />
          {tentouEnviar && erroTitulo && <p className="mt-1 text-xs text-perigo">{erroTitulo}</p>}

          <textarea
            value={descricao}
            maxLength={1000}
            rows={4}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Descreva com detalhes: desde quando acontece, se afeta todos os aparelhos, o que já tentou…"
            aria-label="Descrição"
            className="mt-3 w-full resize-none bg-transparent text-sm leading-relaxed text-texto-2 placeholder:text-apagado focus:outline-none"
          />
          {tentouEnviar && erroDescricao && (
            <p className="-mt-1 mb-2 text-xs text-perigo">{erroDescricao}</p>
          )}

          {/* Atalhos */}
          {!titulo && (
            <div className="mb-4 flex flex-wrap gap-1.5">
              {SUGESTOES.map(({ titulo: t, prioridade: p, icone: Icone }) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTitulo(t);
                    setPrioridade(p);
                  }}
                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-linha px-2.5 text-xs text-suave transition hover:border-borda-forte hover:bg-hover hover:text-texto"
                >
                  <Icone className="size-3.5" />
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Prioridade */}
        <fieldset className="border-t border-linha px-5 py-4">
          <legend className="sr-only">Prioridade</legend>
          <p className="mb-2 text-xs font-medium text-suave">Quão urgente é?</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {[...ORDEM_PRIORIDADE].reverse().map((p) => (
              <label
                key={p}
                className={clsx(
                  "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 transition",
                  prioridade === p
                    ? "border-destaque/60 bg-destaque/[0.08]"
                    : "border-linha hover:border-borda-forte hover:bg-hover/50",
                )}
              >
                <input
                  type="radio"
                  name="prioridade"
                  checked={prioridade === p}
                  onChange={() => setPrioridade(p)}
                  className="sr-only"
                />
                <IconePrioridade prioridade={p} className="mt-0.5 size-3.5" />
                <span>
                  <span className="block text-[13px] font-medium text-texto">{PRIORIDADE[p].rotulo}</span>
                  <span className="block text-xs leading-snug text-suave">{PRIORIDADE[p].descricao}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {erroEnvio && (
          <p className="mx-5 mb-4 rounded-lg border border-perigo/25 bg-perigo/[0.06] px-3 py-2 text-[13px] text-perigo">
            {erroEnvio}
          </p>
        )}

        {/* Rodapé */}
        <div className="flex flex-col gap-3 border-t border-linha px-5 py-3 sm:flex-row sm:items-center">
          <p className="flex flex-1 items-center gap-1.5 text-xs text-suave">
            <Lightbulb className="size-3.5 text-destaque" />
            Reiniciar o roteador resolve muitos casos.
          </p>
          <div className="flex items-center justify-end gap-2">
            <Botao type="button" variante="fantasma" onClick={aoFechar}>
              Cancelar
            </Botao>
            <Botao type="submit" carregando={enviando}>
              Abrir chamado
              <span className="ml-1 hidden items-center gap-0.5 sm:flex">
                <Tecla className="border-white/20 bg-white/10 text-white/80">Ctrl</Tecla>
                <Tecla className="border-white/20 bg-white/10 text-white/80">↵</Tecla>
              </span>
            </Botao>
          </div>
        </div>
      </form>
    </div>
  );
}
