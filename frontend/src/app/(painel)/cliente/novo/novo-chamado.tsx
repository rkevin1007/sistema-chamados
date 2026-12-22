"use client";

import clsx from "clsx";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { IconePrioridade } from "@/components/icones";
import { useToast } from "@/components/toast";
import { Botao, CabecalhoPagina, classeCampo, classesBotao, ErroFormulario, Folha, Pagina } from "@/components/ui";
import { api, ApiError, type Prioridade } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { codigo, ORDEM_PRIORIDADE, PRIORIDADE } from "@/lib/format";
import { EscolherMotivo, IconeMotivo, PROBLEMAS } from "../problemas";

const LIMITE_DESCRICAO = 1000;
const DEPOIS = ["Seu chamado entra na fila.", "Um técnico assume e a conversa abre.", "Vocês resolvem por ali ou combinam uma visita."];

/**
 * Abrir chamado em dois passos: escolher o motivo e contar o problema.
 * O motivo fica no endereço (?tipo=sem_internet), então o Voltar do navegador
 * leva ao passo anterior e trocar de motivo não apaga o que já foi escrito.
 */
export function NovoChamado() {
  const tipo = useSearchParams().get("tipo");
  const motivo = PROBLEMAS.find((p) => p.categoria === tipo);
  const router = useRouter();
  const notificar = useToast();
  const { atualizarNaLista } = useChamados();

  // null = a pessoa ainda não mexeu: vale o texto e a urgência prontos do motivo.
  const [tituloEscrito, setTitulo] = useState<string | null>(null);
  const [prioridadeEscolhida, setPrioridade] = useState<Prioridade | null>(null);
  const titulo = tituloEscrito ?? motivo?.titulo ?? "";
  const prioridade = prioridadeEscolhida ?? motivo?.prioridade ?? "media";
  const [descricao, setDescricao] = useState("");
  const [tentouEnviar, setTentouEnviar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const campoTitulo = useRef<HTMLInputElement>(null);
  const campoDescricao = useRef<HTMLTextAreaElement>(null);

  const erroTitulo = titulo.trim().length < 5 ? "Escreva um resumo com pelo menos 5 letras." : null;
  const erroDescricao =
    descricao.trim().length < 10 ? "Conte um pouco mais, com pelo menos 10 letras." : null;

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setTentouEnviar(true);
    if (enviando || !motivo) return;
    // Leva o cursor até o primeiro campo que falta.
    if (erroTitulo) return campoTitulo.current?.focus();
    if (erroDescricao) return campoDescricao.current?.focus();

    setEnviando(true);
    setErroEnvio(null);
    try {
      const chamado = await api.abrirChamado({ titulo: titulo.trim(), descricao: descricao.trim(), categoria: motivo.categoria, prioridade });
      atualizarNaLista(chamado);
      notificar({ tipo: "sucesso", titulo: `Chamado ${codigo(chamado.id)} aberto`, descricao: "Os técnicos já veem ele na fila." });
      router.replace(`/chamados/${chamado.id}`);
    } catch (err) {
      setErroEnvio(err instanceof ApiError ? err.message : "Não foi possível abrir o chamado. Tente de novo.");
      setEnviando(false);
    }
  }

  if (!motivo) {
    return (
      <Pagina className="max-w-[92rem]!">
        <CabecalhoPagina titulo="O que está acontecendo?" descricao="Escolha o motivo. Ele ajuda o técnico a saber por onde começar." />
        <div className="mt-7">
          <EscolherMotivo />
        </div>
      </Pagina>
    );
  }

  return (
    <Pagina>
      <Link
        href="/cliente/novo"
        className="-ml-2 inline-flex h-10 items-center gap-2 rounded-lg px-2 font-semibold text-ligacao hover:bg-hover"
      >
        <ArrowLeft className="size-4.5" aria-hidden />
        Escolher outro motivo
      </Link>
      <div className="mt-3 flex items-center gap-4">
        <IconeMotivo categoria={motivo.categoria} />
        <div>
          <h1 className="text-titulo font-bold tracking-tight">{motivo.rotulo}</h1>
          <p className="mt-0.5 text-suave">Conte o que está acontecendo para o técnico já chegar sabendo.</p>
        </div>
      </div>

      <div className="mt-6 grid items-start gap-x-8 gap-y-6 lg:grid-cols-[minmax(0,1fr)_17.5rem] xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Folha className="p-5 sm:p-8">
          <form
            onSubmit={enviar}
            onKeyDown={(e) => {
              // Ctrl+Enter envia de qualquer campo, até da descrição.
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.requestSubmit();
            }}
            noValidate
            className="space-y-8"
          >
            <div>
              <label htmlFor="titulo" className="mb-2 block text-sub font-bold">
                Resumo
              </label>
              <input
                ref={campoTitulo}
                id="titulo"
                value={titulo}
                maxLength={100}
                onChange={(e) => setTitulo(e.target.value)}
                placeholder="Ex.: a internet cai toda noite"
                aria-invalid={tentouEnviar && !!erroTitulo}
                aria-describedby="erro-titulo"
                className={classeCampo}
              />
              <p id="erro-titulo" className="mt-1.5 font-medium text-perigo empty:hidden">
                {tentouEnviar && erroTitulo}
              </p>
            </div>

            <div>
              <label htmlFor="descricao" className="block text-sub font-bold">
                Conte os detalhes
              </label>
              <p id="ajuda-descricao" className="mt-0.5 text-suave">
                Desde quando acontece, se afeta todos os aparelhos e o que você já tentou.
              </p>
              <textarea
                ref={campoDescricao}
                id="descricao"
                value={descricao}
                maxLength={LIMITE_DESCRICAO}
                rows={5}
                onChange={(e) => setDescricao(e.target.value)}
                aria-invalid={tentouEnviar && !!erroDescricao}
                aria-describedby="ajuda-descricao erro-descricao"
                className={clsx(classeCampo, "mt-3 h-auto! resize-y py-2.5")}
              />
              <div className="mt-1.5 flex justify-between gap-4">
                <p id="erro-descricao" className="font-medium text-perigo">
                  {tentouEnviar && erroDescricao}
                </p>
                <p className="shrink-0 text-nota text-suave tabular-nums">
                  {descricao.length} de {LIMITE_DESCRICAO}
                </p>
              </div>
            </div>

            <fieldset>
              <legend className="text-sub font-bold">Qual é a urgência?</legend>
              <div className="mt-3 grid gap-2 xl:grid-cols-3">
                {ORDEM_PRIORIDADE.map((p) => (
                  <Opcao key={p} nome="prioridade" marcada={prioridade === p} aoMarcar={() => setPrioridade(p)}>
                    <IconePrioridade prioridade={p} className="size-4.5" decorativo />
                    <span>
                      <span className="block font-semibold">{PRIORIDADE[p].rotulo}</span>
                      <span className="block text-suave">{PRIORIDADE[p].descricao}</span>
                    </span>
                  </Opcao>
                ))}
              </div>
            </fieldset>

            {erroEnvio && <ErroFormulario>{erroEnvio}</ErroFormulario>}

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <Botao type="submit" tamanho="lg" carregando={enviando}>
                Abrir chamado
              </Botao>
              <Link href="/cliente" className={classesBotao("fantasma", "lg")}>
                Cancelar
              </Link>
            </div>
          </form>
        </Folha>

        {/* No celular a dica vem antes do formulário: pode resolver sem precisar do chamado. */}
        <aside className="flex flex-col gap-6 max-lg:contents lg:sticky lg:top-9">
          {motivo.dica && (
            <section className="rounded-2xl bg-tinta p-5 max-lg:order-first">
              <h2 className="font-bold">Tente isto primeiro</h2>
              <p className="mt-1.5 text-texto-2">{motivo.dica}</p>
            </section>
          )}
          <section className="px-1">
            <h2 className="font-bold">O que acontece depois</h2>
            <ol className="mt-3 space-y-3 text-texto-2">
              {DEPOIS.map((passo, i) => (
                <li key={passo} className="flex gap-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-destaque text-nota font-bold text-ligacao">
                    {i + 1}
                  </span>
                  {passo}
                </li>
              ))}
            </ol>
          </section>
        </aside>
      </div>
    </Pagina>
  );
}

/** Opção grande de marcar uma só. O <input> real fica escondido, mas funciona com teclado. */
function Opcao({
  nome,
  marcada,
  aoMarcar,
  children,
}: {
  nome: string;
  marcada: boolean;
  aoMarcar: () => void;
  children: React.ReactNode;
}) {
  return (
    <label
      className={clsx(
        "flex min-h-13 items-center gap-3.5 rounded-lg border px-4 py-2.5 transition-colors",
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ligacao",
        marcada ? "border-ligacao bg-tinta inset-ring inset-ring-ligacao" : "border-borda-campo/60 hover:bg-hover",
      )}
    >
      <input type="radio" name={nome} checked={marcada} onChange={aoMarcar} className="sr-only" />
      {children}
    </label>
  );
}
