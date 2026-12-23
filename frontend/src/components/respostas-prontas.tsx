"use client";

import clsx from "clsx";
import { MessageSquareText } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { api, ApiError, type RespostaPronta } from "@/lib/api";
import { useCarregar } from "@/lib/hooks";
import { useUsuario } from "@/lib/sessao";
import { CampoBusca } from "./filtros";
import { Janela } from "./janela";
import { ErroApi, Skeleton } from "./ui";

export type NomesDaConversa = { cliente: string; tecnico: string };

/** Troca {cliente} e {tecnico} pelos nomes de quem está na conversa. */
export function preencher(texto: string, nomes: NomesDaConversa) {
  return texto.replaceAll("{cliente}", nomes.cliente).replaceAll("{tecnico}", nomes.tecnico);
}

/** Ignora maiúsculas e acentos: "tecnico" encontra "técnico". */
const simples = (texto: string) => texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const A_VISTA = 10; // as outras ficam na lista completa

const classeBotaoResposta =
  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-nota font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-150 ease-saida active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 pointer-coarse:h-10";

/**
 * Botões acima do campo da mensagem: um toque envia o texto. No celular e em janelas baixas,
 * ficam em uma linha só, que rola para o lado, para sobrar espaço para as mensagens.
 */
export function RespostasRapidas({
  nomes,
  ocupado,
  aoEnviar,
  aoVerTodas,
}: {
  nomes: NomesDaConversa;
  ocupado: boolean;
  aoEnviar: (texto: string) => void;
  aoVerTodas: () => void;
}) {
  const [respostas, setRespostas] = useState<RespostaPronta[] | null>(null);
  const carregar = useCallback(async () => {
    try {
      setRespostas(await api.listarRespostas());
    } catch {
      setRespostas([]); // "Mais respostas" continua ali, com o erro e o botão de tentar de novo
    }
  }, []);
  useCarregar(carregar);

  return (
    <div
      role="group"
      aria-label="Respostas prontas"
      className="-mx-3 mb-2.5 flex items-center gap-1.5 overflow-x-auto px-3 py-1 [scrollbar-width:thin] pointer-coarse:[scrollbar-width:none] [@media(min-width:64rem)_and_(min-height:54rem)]:flex-wrap"
    >
      <span className="mr-1 shrink-0 text-nota text-suave">Enviar:</span>
      {respostas === null && <Skeleton className="h-9 w-64 rounded-full" />}
      {respostas?.slice(0, A_VISTA).map((r) => {
        const texto = preencher(r.texto, nomes);
        return (
          <button
            key={r.id}
            type="button"
            disabled={ocupado}
            title={texto}
            // O segundo clique de um clique duplo não envia de novo.
            onClick={(e) => e.detail < 2 && aoEnviar(texto)}
            className={clsx(classeBotaoResposta, "border-borda-campo/60 text-texto-2 hover:border-ligacao hover:bg-tinta hover:text-ligacao")}
          >
            {r.titulo}
          </button>
        );
      })}
      {/* Fica preso à direita enquanto a fila rola por baixo. */}
      <span className="sticky -right-3 -mr-3 shrink-0 bg-folha pr-3">
        <button
          type="button"
          disabled={ocupado}
          onClick={aoVerTodas}
          title="Ver todas e mudar o texto antes de enviar"
          className={clsx(classeBotaoResposta, "border-transparent text-ligacao hover:bg-hover")}
        >
          <MessageSquareText className="size-4" aria-hidden />
          <span className="max-sm:sr-only">Mais respostas</span>
        </button>
      </span>
    </div>
  );
}

/** A lista completa: o texto escolhido vai para o campo, para mudar antes de enviar. */
export function EscolherResposta({
  nomes,
  aoFechar,
  aoEscolher,
}: {
  nomes: NomesDaConversa;
  aoFechar: () => void;
  aoEscolher: (texto: string) => void;
}) {
  const usuario = useUsuario();
  const [respostas, setRespostas] = useState<RespostaPronta[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState("");

  const carregar = useCallback(async () => {
    try {
      setRespostas(await api.listarRespostas());
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Não foi possível abrir a lista.");
    }
  }, []);
  useCarregar(carregar);

  const termo = simples(busca.trim());
  const lista = respostas
    ?.map((r) => ({ ...r, texto: preencher(r.texto, nomes) }))
    .filter((r) => simples(`${r.titulo} ${r.texto}`).includes(termo));

  return (
    <Janela titulo="Respostas prontas" aoFechar={aoFechar} className="max-w-xl">
      <p className="-mt-3 mb-4 text-texto-2">Escolha um texto. Ele vai para o campo da mensagem, e você pode mudar antes de enviar.</p>
      {erro ? (
        <ErroApi mensagem={erro} aoTentar={carregar} />
      ) : (
        <>
          {/* Lista curta cabe na tela: a busca só aparece quando ajuda. */}
          {(respostas?.length ?? 0) > 6 && (
            <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Título ou parte do texto" className="mb-3" />
          )}
          {!lista ? (
            <Skeleton className="h-48 w-full rounded-xl" />
          ) : lista.length === 0 ? (
            <p className="py-6 text-center text-suave">
              {termo ? "Nenhuma resposta com esse texto." : "Ainda não há respostas prontas."}
              {!termo && usuario?.perfil === "admin" && (
                <Link href="/admin/respostas" className="ml-1 font-semibold text-ligacao underline underline-offset-4">
                  Criar a primeira
                </Link>
              )}
            </p>
          ) : (
            <ul className="-mx-3 max-h-[52dvh] overflow-y-auto overscroll-contain">
              {lista.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => aoEscolher(r.texto)}
                    className="block w-full rounded-lg px-3 py-3 text-left -outline-offset-2 transition-colors hover:bg-hover"
                  >
                    <span className="block font-semibold">{r.titulo}</span>
                    <span className="mt-0.5 line-clamp-3 whitespace-pre-wrap text-texto-2 wrap-anywhere">{r.texto}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Janela>
  );
}
