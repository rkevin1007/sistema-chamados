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
import { PROBLEMAS, type Problema } from "../problemas";

const LIMITE_DESCRICAO = 1000;

/** A key faz o formulário recomeçar quando o motivo do endereço muda. */
export function NovoChamado() {
  const tipo = useSearchParams().get("tipo");
  return <Formulario key={tipo} tipoNoEndereco={tipo} />;
}

function Formulario({ tipoNoEndereco }: { tipoNoEndereco: string | null }) {
  const router = useRouter();
  const notificar = useToast();
  const { atualizarNaLista } = useChamados();
  const inicial = PROBLEMAS.find((p) => p.categoria === tipoNoEndereco);

  const [categoria, setCategoria] = useState(inicial?.categoria ?? null);
  const [titulo, setTitulo] = useState(inicial?.titulo ?? "");
  const [descricao, setDescricao] = useState("");
  const [prioridade, setPrioridade] = useState<Prioridade>(inicial?.prioridade ?? "media");
  const [tentouEnviar, setTentouEnviar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const motivos = useRef<HTMLFieldSetElement>(null);
  const campoTitulo = useRef<HTMLInputElement>(null);
  const campoDescricao = useRef<HTMLTextAreaElement>(null);

  const erroTitulo = titulo.trim().length < 5 ? "Escreva um resumo com pelo menos 5 letras." : null;
  const erroDescricao =
    descricao.trim().length < 10 ? "Conte um pouco mais, com pelo menos 10 letras." : null;

  function escolher(problema: Problema) {
    // Só troca o resumo se ele ainda for um texto pronto: o que o cliente escreveu fica.
    const textoPronto = titulo.trim() === "" || PROBLEMAS.some((p) => p.titulo === titulo);
    if (textoPronto) setTitulo(problema.titulo);
    setCategoria(problema.categoria);
    setPrioridade(problema.prioridade);
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setTentouEnviar(true);
    if (enviando) return;
    // Leva o cursor até o primeiro campo que falta.
    if (!categoria) return motivos.current?.querySelector("input")?.focus();
    if (erroTitulo) return campoTitulo.current?.focus();
    if (erroDescricao) return campoDescricao.current?.focus();

    setEnviando(true);
    setErroEnvio(null);
    try {
      const chamado = await api.abrirChamado({ titulo: titulo.trim(), descricao: descricao.trim(), categoria, prioridade });
      atualizarNaLista(chamado);
      notificar({ tipo: "sucesso", titulo: `Chamado ${codigo(chamado.id)} aberto`, descricao: "Os técnicos já veem ele na fila." });
      router.replace(`/chamados/${chamado.id}`);
    } catch (err) {
      setErroEnvio(err instanceof ApiError ? err.message : "Não foi possível abrir o chamado. Tente de novo.");
      setEnviando(false);
    }
  }

  return (
    <Pagina>
      <Link
        href="/cliente"
        className="-ml-2 inline-flex h-10 items-center gap-2 rounded-lg px-2 font-semibold text-ligacao hover:bg-hover"
      >
        <ArrowLeft className="size-4.5" aria-hidden />
        Meus chamados
      </Link>
      <div className="mt-2">
        <CabecalhoPagina titulo="Abrir chamado" />
      </div>

      <div className="mt-6 grid items-start gap-x-10 gap-y-8 xl:grid-cols-[minmax(0,42rem)_1fr]">
        <Folha className="p-5 sm:p-8">
          <form
            onSubmit={enviar}
            onKeyDown={(e) => {
              // Ctrl+Enter envia de qualquer campo, até da descrição.
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) e.currentTarget.requestSubmit();
            }}
            noValidate
            className="space-y-9"
          >
            <fieldset ref={motivos} aria-describedby="erro-motivo">
              <legend className="text-sub font-bold">O que está acontecendo?</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {PROBLEMAS.map((p) => (
                  <Opcao key={p.categoria} nome="categoria" marcada={categoria === p.categoria} aoMarcar={() => escolher(p)}>
                    <p.icone className="size-5 shrink-0 text-ligacao" aria-hidden />
                    <span className="font-semibold">{p.rotulo}</span>
                  </Opcao>
                ))}
              </div>
              <p id="erro-motivo" className="mt-2 font-medium text-perigo empty:hidden">
                {tentouEnviar && !categoria && "Escolha o motivo. Ele ajuda o técnico a saber por onde começar."}
              </p>
              <label htmlFor="titulo" className="mt-5 mb-1.5 block font-semibold">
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
            </fieldset>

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
              <div className="mt-3 space-y-2">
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

        <aside className="max-w-md space-y-7 xl:sticky xl:top-9 xl:pt-2">
          <section>
            <h2 className="text-sub font-bold">Antes de abrir</h2>
            <p className="mt-1.5 text-texto-2">
              Reinicie o roteador. Isso resolve muitos casos de internet lenta ou parada.
            </p>
          </section>
          <section>
            <h2 className="text-sub font-bold">O que acontece depois</h2>
            <p className="mt-1.5 text-texto-2">
              Seu chamado entra na fila e um técnico assume. A partir daí vocês conversam pelo próprio chamado, e muita
              coisa se resolve sem precisar de visita.
            </p>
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
