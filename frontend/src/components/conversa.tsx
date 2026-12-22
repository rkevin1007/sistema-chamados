"use client";

import clsx from "clsx";
import { ArrowDown, SendHorizontal } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { api, ApiError, type Chamado, type Mensagem, type UsuarioResumo } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { formatarDia, formatarHora } from "@/lib/format";
import { useAtualizacaoAutomatica } from "@/lib/hooks";
import { primeiroNome } from "@/lib/perfil";
import { conversaDe } from "@/lib/regras";
import { useUsuario } from "@/lib/sessao";
import { Botao, classeCampo, Skeleton } from "./ui";

const INTERVALO = 4_000;
const LIMITE_POR_BUSCA = 200; // o mesmo da API
const LIMITE_TEXTO = 2000;

/** Junta as mensagens que chegaram com as que já estavam na tela, sem repetir e em ordem. */
function unir(atuais: Mensagem[], novas: Mensagem[]) {
  const conhecidas = new Set(atuais.map((m) => m.id));
  const ineditas = novas.filter((m) => !conhecidas.has(m.id));
  return ineditas.length ? [...atuais, ...ineditas].sort((a, b) => a.id - b.id) : atuais;
}

/**
 * Conversa entre o cliente e o técnico responsável.
 * O relato do cliente é a primeira mensagem, então a história começa do começo.
 * Busca mensagens novas a cada 4 segundos enquanto a aba do navegador está visível.
 */
export function Conversa({
  chamado,
  abrirPronta = false,
  aoFechar,
}: {
  chamado: Chamado;
  /** Acabou de assumir: leva a tela e o cursor até o campo de resposta. */
  abrirPronta?: boolean;
  /** A API avisou que a conversa não aceita mais mensagens (ex.: foi resolvido em outra aba). */
  aoFechar: () => void;
}) {
  const usuario = useUsuario();
  const { zerarNaoLidas, registrarMensagem } = useChamados();
  const { participa, aviso } = conversaDe(chamado, usuario);

  const [mensagens, setMensagens] = useState<Mensagem[] | null>(null);
  const [falhou, setFalhou] = useState(false);
  const [temNova, setTemNova] = useState(false);

  // Cópias lidas dentro das buscas, que não dependem da renderização.
  const lista = useRef<Mensagem[]>([]);
  const lidaAte = useRef(0);
  const rolagem = useRef<HTMLDivElement>(null);
  const noFim = useRef(true);
  const secao = useRef<HTMLElement>(null);

  const acrescentar = useCallback((novas: Mensagem[]) => {
    lista.current = unir(lista.current, novas);
    setMensagens(lista.current);
  }, []);

  const buscar = useCallback(async () => {
    if (document.hidden) return;
    try {
      for (;;) {
        // Pede de novo as últimas 10: se duas pessoas enviam no mesmo instante,
        // uma mensagem pode aparecer com número menor que outra que já chegou.
        const depoisDe = lista.current.at(-10)?.id ?? 0;
        const novas = await api.listarMensagens(chamado.id, depoisDe);
        acrescentar(novas);
        if (novas.length < LIMITE_POR_BUSCA) break;
      }
      setFalhou(false);

      const ultima = lista.current.at(-1)?.id ?? 0;
      if (participa && ultima > lidaAte.current) {
        await api.marcarLidas(chamado.id, ultima);
        lidaAte.current = ultima;
        zerarNaoLidas(chamado.id);
      }
    } catch {
      setFalhou(true); // tenta de novo sozinho na próxima busca
    }
  }, [chamado.id, participa, acrescentar, zerarNaoLidas]);

  // Propor, confirmar ou recusar uma visita também escreve na conversa: busca logo, sem esperar.
  useAtualizacaoAutomatica(buscar, INTERVALO, `${chamado.visita?.id} ${chamado.visita?.situacao}`);

  // Mensagem nova: acompanha o fim da conversa, menos se a pessoa subiu para ler o que veio antes.
  const total = mensagens?.length ?? 0;
  const ultima = mensagens?.at(-1);
  const ultimaMinha = ultima?.autor.id === usuario?.id;
  useLayoutEffect(() => {
    const caixa = rolagem.current;
    if (!caixa || total === 0) return;
    if (noFim.current || ultimaMinha) caixa.scrollTop = caixa.scrollHeight;
    else setTemNova(true);
  }, [total, ultimaMinha]);

  useEffect(() => {
    if (ultima) registrarMensagem(chamado.id, ultima);
  }, [chamado.id, ultima, registrarMensagem]);

  // Espera as mensagens chegarem: antes disso a conversa ainda não tem o tamanho final.
  const carregou = mensagens !== null;
  useEffect(() => {
    const alvo = window.location.hash;
    const responder = abrirPronta || alvo === "#responder";
    if (!carregou || (!responder && alvo !== "#conversa")) return;
    secao.current?.scrollIntoView({ block: "nearest" });
    if (responder) secao.current?.querySelector("textarea")?.focus({ preventScroll: true });
  }, [carregou, abrirPronta]);

  const relato = { id: 0, texto: chamado.descricao, autor: chamado.cliente, criado_em: chamado.criado_em };
  const outro = usuario?.perfil === "cliente" ? chamado.tecnico : chamado.cliente;

  return (
    <section ref={secao} aria-label="Conversa" className="scroll-mt-18 scroll-mb-24 overflow-hidden rounded-2xl border border-linha lg:scroll-my-4">
      <h2 className="border-b border-linha px-4 py-3 font-bold sm:px-5">
        {participa && outro ? `Conversa com ${primeiroNome(outro.nome)}` : "Conversa"}
      </h2>

      <div className="relative">
        <div
          ref={rolagem}
          role="log"
          aria-label="Mensagens"
          tabIndex={0}
          onScroll={(e) => {
            const { scrollHeight, scrollTop, clientHeight } = e.currentTarget;
            noFim.current = scrollHeight - scrollTop - clientHeight < 48;
            if (noFim.current) setTemNova(false);
          }}
          className={clsx(
            "max-h-[min(30rem,40dvh)] overflow-y-auto overscroll-contain px-4 py-4 -outline-offset-2 sm:px-5",
            // No computador, a conversa aberta ocupa a altura da tela, com o campo sempre à vista.
            aviso ? "lg:max-h-[max(18rem,calc(100dvh-24rem))]" : "lg:h-[max(18rem,calc(100dvh-24rem))] lg:max-h-none",
          )}
        >
          {mensagens === null && !falhou ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-2/3 rounded-2xl" />
              <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
            </div>
          ) : (
            <Mensagens itens={[relato, ...(mensagens ?? [])]} usuario={usuario ?? null} />
          )}
        </div>
        {temNova && (
          <button
            type="button"
            onClick={() => {
              const caixa = rolagem.current;
              if (caixa) caixa.scrollTop = caixa.scrollHeight;
            }}
            className="absolute bottom-3 left-1/2 flex h-10 -translate-x-1/2 items-center gap-2 rounded-full bg-destaque px-4 font-semibold text-white shadow-[0_8px_24px_-8px_var(--sombra)]"
          >
            <ArrowDown className="size-4" aria-hidden />
            Mensagem nova
          </button>
        )}
      </div>

      {falhou && (
        <p role="status" className="bg-perigo-tinta px-4 py-2 text-nota font-medium text-perigo sm:px-5">
          Sem conexão com a conversa. Tentando de novo…
        </p>
      )}

      {aviso ? (
        <p className="border-t border-linha px-4 py-3.5 text-suave sm:px-5">{aviso}</p>
      ) : (
        <Resposta
          chamadoId={chamado.id}
          destinatario={outro ? primeiroNome(outro.nome) : null}
          aoEnviar={(m) => {
            noFim.current = true;
            acrescentar([m]);
            // Já aqui, e não só no efeito: quem envia e sai na hora encontra o cartão no grupo certo.
            registrarMensagem(chamado.id, m);
          }}
          aoRecusar={aoFechar}
        />
      )}
    </section>
  );
}

function Mensagens({
  itens,
  usuario,
}: {
  itens: { id: number; texto: string; autor: UsuarioResumo; criado_em: string }[];
  usuario: UsuarioResumo | null;
}) {
  const souCliente = usuario?.perfil === "cliente";
  return (
    <ol>
      {itens.map((m, i) => {
        const anterior = itens[i - 1];
        const dia = formatarDia(m.criado_em);
        const mudouDia = !anterior || formatarDia(anterior.criado_em) !== dia;
        const seguida = !mudouDia && anterior.autor.id === m.autor.id;
        // Quem está vendo fica à direita. A equipe toda conta como um lado só.
        const meuLado = (m.autor.perfil === "cliente") === souCliente;
        return (
          <li key={m.id}>
            {mudouDia && (
              <p className={clsx("text-center text-nota font-semibold text-suave", i > 0 && "mt-5")}>{dia}</p>
            )}
            <div className={clsx("flex flex-col", meuLado ? "items-end" : "items-start", seguida ? "mt-1" : "mt-4")}>
              {!seguida && (
                <p className="mb-1 px-1 text-nota text-suave">
                  <span className="font-semibold text-texto-2">
                    {m.autor.id === usuario?.id ? "Você" : primeiroNome(m.autor.nome)}
                  </span>{" "}
                  {formatarHora(m.criado_em)}
                </p>
              )}
              <p
                className={clsx(
                  "max-w-[min(85%,34rem)] rounded-2xl px-4 py-2.5 whitespace-pre-wrap wrap-anywhere",
                  meuLado ? "bg-tinta" : "bg-fundo",
                )}
              >
                {m.texto}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Resposta({
  chamadoId,
  destinatario,
  aoEnviar,
  aoRecusar,
}: {
  chamadoId: number;
  destinatario: string | null;
  aoEnviar: (m: Mensagem) => void;
  aoRecusar: () => void;
}) {
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const campo = useRef<HTMLTextAreaElement>(null);

  async function enviar() {
    if (enviando || !texto.trim()) return;
    setEnviando(true);
    setErro(null);
    try {
      aoEnviar(await api.enviarMensagem(chamadoId, texto.trim()));
      setTexto("");
    } catch (e) {
      // O texto fica no campo, para a pessoa não precisar escrever de novo.
      setErro(e instanceof ApiError ? e.message : "A mensagem não foi enviada. Tente de novo.");
      if (e instanceof ApiError && (e.tipo === "conflito" || e.tipo === "sem_permissao")) aoRecusar();
    } finally {
      setEnviando(false);
      campo.current?.focus();
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void enviar();
      }}
      className="border-t border-linha p-3"
    >
      {erro && (
        <p role="alert" className="mb-2 px-1 font-medium text-perigo">
          {erro}
        </p>
      )}
      <div className="flex items-end gap-2">
        <textarea
          ref={campo}
          rows={1}
          value={texto}
          maxLength={LIMITE_TEXTO}
          readOnly={enviando}
          onChange={(e) => setTexto(e.target.value)}
          onKeyDown={(e) => {
            // Enter envia e Shift+Enter pula linha. No celular, o Enter só pula linha.
            const noCelular = window.matchMedia("(pointer: coarse)").matches;
            if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing || noCelular) return;
            e.preventDefault();
            void enviar();
          }}
          aria-label={destinatario ? `Mensagem para ${destinatario}` : "Mensagem"}
          placeholder="Escreva sua mensagem"
          className={clsx(classeCampo, "field-sizing-content h-auto! max-h-40 min-h-11 flex-1 resize-none py-2.5")}
        />
        <Botao type="submit" className="h-11 shrink-0" carregando={enviando} disabled={!texto.trim()}>
          {!enviando && <SendHorizontal className="size-4.5" aria-hidden />}
          <span className="max-sm:sr-only">Enviar</span>
        </Botao>
      </div>
    </form>
  );
}
