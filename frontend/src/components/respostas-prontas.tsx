"use client";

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

/** Lista para o técnico escolher um texto durante a conversa. */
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
