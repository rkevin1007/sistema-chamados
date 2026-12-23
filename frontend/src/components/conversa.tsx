"use client";

import clsx from "clsx";
import { ArrowDown, ImagePlus, SendHorizontal, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { api, ApiError, type Chamado, type Mensagem, type UsuarioResumo } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { formatarDia, formatarHora } from "@/lib/format";
import { useAtualizacaoAutomatica } from "@/lib/hooks";
import { primeiroNome } from "@/lib/perfil";
import { conversaDe } from "@/lib/regras";
import { useUsuario } from "@/lib/sessao";
import { Janela } from "./janela";
import { EscolherResposta, RespostasRapidas, type NomesDaConversa } from "./respostas-prontas";
import { Botao, classeCampo, Skeleton } from "./ui";

const INTERVALO = 4_000;
const LIMITE_POR_BUSCA = 200; // o mesmo da API
const LIMITE_TEXTO = 2000;
const LIMITE_FOTO = 12 * 1024 * 1024;
const TIPOS_FOTO = ["image/jpeg", "image/png", "image/webp"];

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

  // Reabrir e combinar uma visita também escrevem na conversa: busca logo, sem esperar.
  useAtualizacaoAutomatica(buscar, INTERVALO, `${chamado.status} ${chamado.visita?.id} ${chamado.visita?.situacao}`);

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

  // O campo cresceu (texto longo, foto, respostas prontas): a última mensagem continua à vista.
  useEffect(() => {
    const caixa = rolagem.current;
    if (!caixa) return;
    const observador = new ResizeObserver(() => {
      if (noFim.current) caixa.scrollTop = caixa.scrollHeight;
    });
    observador.observe(caixa);
    return () => observador.disconnect();
  }, []);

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

  const relato: Mensagem = { id: 0, texto: chamado.descricao, foto: null, autor: chamado.cliente, criado_em: chamado.criado_em };
  const outro = usuario?.perfil === "cliente" ? chamado.tecnico : chamado.cliente;

  return (
    <section ref={secao} aria-label="Conversa" className={clsx(
        "flex scroll-mt-18 scroll-mb-24 flex-col overflow-hidden rounded-2xl border border-linha lg:scroll-my-4",
        // No computador, a conversa aberta ocupa a altura da tela, com o campo sempre à vista.
        !aviso && "lg:h-[max(28rem,calc(100dvh-21rem))]",
      )}
    >
      <h2 className="border-b border-linha px-4 py-3 font-bold sm:px-5">
        {participa && outro ? `Conversa com ${primeiroNome(outro.nome)}` : "Conversa"}
      </h2>

      <div className="relative flex min-h-0 flex-1 flex-col">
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
            "flex max-h-[min(30rem,40dvh)] md:max-h-[min(38rem,46dvh)] baixa:max-h-[58dvh] flex-1 flex-col overflow-y-auto overscroll-contain px-4 py-4 -outline-offset-2 sm:px-5",
            aviso ? "lg:max-h-[max(18rem,calc(100dvh-29rem))]" : "lg:max-h-none",
          )}
        >
          {mensagens === null && !falhou ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-2/3 rounded-2xl" />
              <Skeleton className="ml-auto h-10 w-1/2 rounded-2xl" />
            </div>
          ) : (
            <Mensagens chamadoId={chamado.id} itens={[relato, ...(mensagens ?? [])]} usuario={usuario ?? null} />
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
          nomes={
            usuario && usuario.perfil !== "cliente"
              ? { cliente: primeiroNome(chamado.cliente.nome), tecnico: primeiroNome(usuario.nome) }
              : undefined
          }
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
  chamadoId,
  itens,
  usuario,
}: {
  chamadoId: number;
  itens: Mensagem[];
  usuario: UsuarioResumo | null;
}) {
  const souCliente = usuario?.perfil === "cliente";
  return (
    // Poucas mensagens ficam embaixo, perto de onde se escreve.
    <ol className="mt-auto">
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
              <div className={clsx("max-w-[min(85%,34rem)] overflow-hidden rounded-2xl", meuLado ? "bg-tinta" : "bg-fundo")}>
                {m.foto && (
                  <Foto endereco={api.enderecoFoto(chamadoId, m.id)} {...m.foto} de={primeiroNome(m.autor.nome)} />
                )}
                {m.texto && <p className="px-4 py-2.5 whitespace-pre-wrap wrap-anywhere">{m.texto}</p>}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** A foto na conversa; clicar abre em tamanho maior. */
function Foto({ endereco, largura, altura, de }: { endereco: string; largura: number; altura: number; de: string }) {
  const [aberta, setAberta] = useState(false);
  // <img> comum: a foto exige login, e o otimizador de imagens do Next não envia o cookie.
  // O tamanho sai da proporção já conhecida: a conversa não pula quando a imagem chega.
  const proporcao = largura / altura;
  const imagem = (alturaMaxima: string, classe: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={endereco}
      alt={`Foto enviada por ${de}`}
      style={{ aspectRatio: proporcao, width: `min(${largura}px, ${alturaMaxima} * ${proporcao})` }}
      className={clsx("h-auto max-w-full bg-trilho", classe)}
    />
  );
  return (
    <>
      <button type="button" onClick={() => setAberta(true)} title="Ampliar foto" className="block -outline-offset-4">
        {imagem("min(18rem, 45dvh)", "")}
      </button>
      {aberta && (
        <Janela titulo={`Foto enviada por ${de}`} aoFechar={() => setAberta(false)} className="max-w-5xl">
          {imagem("calc(88dvh - 7rem)", "mx-auto rounded-lg")}
        </Janela>
      )}
    </>
  );
}

function Resposta({
  chamadoId,
  destinatario,
  nomes,
  aoEnviar,
  aoRecusar,
}: {
  chamadoId: number;
  destinatario: string | null;
  /** Para a equipe: preenche as respostas prontas. O cliente não tem esses botões. */
  nomes?: NomesDaConversa;
  aoEnviar: (m: Mensagem) => void;
  aoRecusar: () => void;
}) {
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [foto, setFoto] = useState<{ arquivo: File; previa: string } | null>(null);
  const [escolhendo, setEscolhendo] = useState(false);
  const campo = useRef<HTMLTextAreaElement>(null);
  const seletor = useRef<HTMLInputElement>(null);

  // A prévia ocupa memória do navegador até ser liberada.
  const previa = foto?.previa;
  useEffect(() => () => void (previa && URL.revokeObjectURL(previa)), [previa]);

  function escolher(arquivo: File | undefined) {
    if (!arquivo) return;
    if (!TIPOS_FOTO.includes(arquivo.type)) return setErro("Envie uma foto em JPG, PNG ou WebP.");
    if (arquivo.size > LIMITE_FOTO) return setErro("A foto pode ter no máximo 12 MB.");
    setErro(null);
    setFoto({ arquivo, previa: URL.createObjectURL(arquivo) });
    campo.current?.focus();
  }

  /** Com uma resposta pronta, envia só ela: o que a pessoa estava escrevendo continua no campo. */
  async function enviar(pronta?: string) {
    if (enviando || (!pronta && !texto.trim() && !foto)) return;
    setEnviando(true);
    setErro(null);
    try {
      if (pronta) {
        aoEnviar(await api.enviarMensagem(chamadoId, pronta.slice(0, LIMITE_TEXTO)));
        return;
      }
      aoEnviar(
        foto
          ? await api.enviarFoto(chamadoId, foto.arquivo, texto.trim())
          : await api.enviarMensagem(chamadoId, texto.trim()),
      );
      setTexto("");
      setFoto(null);
    } catch (e) {
      // O texto fica no campo, para a pessoa não precisar escrever de novo.
      setErro(e instanceof ApiError ? e.message : "A mensagem não foi enviada. Tente de novo.");
      if (e instanceof ApiError && (e.tipo === "conflito" || e.tipo === "sem_permissao")) aoRecusar();
    } finally {
      setEnviando(false);
      // No celular, focar o campo abriria o teclado por cima da conversa.
      if (!pronta || !window.matchMedia("(pointer: coarse)").matches) campo.current?.focus();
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
      {foto && (
        <div className="mb-2 flex items-center gap-3 rounded-lg bg-fundo p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={foto.previa} alt="Foto escolhida" className="size-14 rounded-md object-cover" />
          <p className="min-w-0 flex-1 truncate text-texto-2">{foto.arquivo.name}</p>
          <button
            type="button"
            onClick={() => setFoto(null)}
            disabled={enviando}
            aria-label="Remover foto"
            className="flex size-10 items-center justify-center rounded-lg text-suave hover:bg-hover hover:text-texto"
          >
            <X className="size-5" />
          </button>
        </div>
      )}
      {nomes && (
        <RespostasRapidas
          nomes={nomes}
          ocupado={enviando}
          aoEnviar={(pronta) => void enviar(pronta)}
          aoVerTodas={() => setEscolhendo(true)}
        />
      )}
      <div className="flex items-end gap-2">
        <input
          ref={seletor}
          type="file"
          accept={TIPOS_FOTO.join(",")}
          hidden
          aria-label="Escolher foto"
          onChange={(e) => {
            escolher(e.target.files?.[0]);
            e.target.value = ""; // permite escolher o mesmo arquivo de novo
          }}
        />
        <button
          type="button"
          onClick={() => seletor.current?.click()}
          disabled={enviando}
          aria-label="Enviar foto"
          title="Enviar foto"
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-suave transition-colors hover:bg-hover hover:text-texto disabled:opacity-50"
        >
          <ImagePlus className="size-5.5" />
        </button>
        <textarea
          ref={campo}
          rows={1}
          value={texto}
          maxLength={LIMITE_TEXTO}
          readOnly={enviando}
          onChange={(e) => setTexto(e.target.value)}
          onPaste={(e) => {
            // Colar uma imagem (Ctrl+V) funciona como escolher o arquivo.
            const colada = [...e.clipboardData.files].find((f) => f.type.startsWith("image/"));
            if (!colada) return;
            e.preventDefault();
            escolher(colada);
          }}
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
        <Botao type="submit" className="h-11 shrink-0" carregando={enviando} disabled={!texto.trim() && !foto}>
          {!enviando && <SendHorizontal className="size-4.5" aria-hidden />}
          <span className="max-sm:sr-only">Enviar</span>
        </Botao>
      </div>
      {nomes && escolhendo && (
        <EscolherResposta
          nomes={nomes}
          aoFechar={() => setEscolhendo(false)}
          aoEscolher={(pronta) => {
            // Só preenche o campo: quem decide a hora de enviar é o técnico.
            setTexto((atual) => (atual.trim() ? `${atual.trimEnd()}\n${pronta}` : pronta).slice(0, LIMITE_TEXTO));
            setEscolhendo(false);
            // Depois que a janela fecha, porque ela devolve o foco para o botão.
            setTimeout(() => campo.current?.focus());
          }}
        />
      )}
    </form>
  );
}
