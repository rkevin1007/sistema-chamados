"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useToast } from "@/components/toast";
import { api, ApiError, type Chamado, type Mensagem, type StatusChamado } from "./api";
import { codigo, STATUS } from "./format";
import { useAtualizacaoAutomatica } from "./hooks";
import { useUsuario } from "./sessao";

// Lista de chamados compartilhada pelas telas internas (menu lateral, etapas,
// "meus chamados", busca rápida). A API já filtra pelo perfil: o cliente
// recebe só os dele. A tabela do admin usa paginação própria no servidor.

/** Quantos chamados a lista compartilhada carrega (o máximo por página da API). */
export const LIMITE_LISTA = 100;

type Estado = {
  chamados: Chamado[] | null;
  total: number;
  erro: ApiError | null;
  carregando: boolean;
  recarregar: () => Promise<void>;
  /** Coloca um chamado novo ou atualizado na lista (ex.: depois de abrir ou mudar no detalhe). */
  atualizarNaLista: (c: Chamado) => void;
  /** Muda o status na hora (atualização otimista) e desfaz se a API recusar. */
  alterarStatus: (c: Chamado, status: StatusChamado) => Promise<Chamado | null>;
  assumir: (c: Chamado) => Promise<Chamado | null>;
  /** A conversa foi lida: tira o aviso na hora, sem esperar a próxima atualização da lista. */
  zerarNaoLidas: (id: number) => void;
  /** Mensagem que acabou de aparecer na conversa: atualiza a prévia nos cartões. */
  registrarMensagem: (id: number, mensagem: Mensagem) => void;
  /** Id do último chamado alterado, para destacar a linha na tela. */
  destaque: number | null;
};

const Contexto = createContext<Estado | null>(null);

export function useChamados() {
  const estado = useContext(Contexto);
  if (!estado) throw new Error("useChamados precisa estar dentro de <ChamadosProvider>");
  return estado;
}

export function ChamadosProvider({ children }: { children: React.ReactNode }) {
  const notificar = useToast();
  const usuario = useUsuario();
  const [chamados, setChamados] = useState<Chamado[] | null>(null);
  const [total, setTotal] = useState(0);
  const [erro, setErro] = useState<ApiError | null>(null);
  const [destaque, setDestaque] = useState<number | null>(null);

  const recarregar = useCallback(async () => {
    try {
      const pagina = await api.listarChamados({ tamanho: LIMITE_LISTA, ordenar: "recentes" });
      setChamados(pagina.itens);
      setTotal(pagina.total);
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e : new ApiError("desconhecido", String(e)));
    }
  }, []);

  useAtualizacaoAutomatica(recarregar, 15_000);

  const atualizarNaLista = useCallback((novo: Chamado) => {
    setChamados((lista) => {
      if (!lista) return lista;
      const existe = lista.some((c) => c.id === novo.id);
      return existe ? lista.map((c) => (c.id === novo.id ? novo : c)) : [novo, ...lista];
    });
    setDestaque(novo.id);
  }, []);

  const zerarNaoLidas = useCallback((id: number) => {
    setChamados((lista) => lista?.map((c) => (c.id === id && c.nao_lidas ? { ...c, nao_lidas: 0 } : c)) ?? lista);
  }, []);

  const registrarMensagem = useCallback((id: number, mensagem: Mensagem) => {
    setChamados(
      (lista) =>
        lista?.map((c) =>
          c.id === id && (c.ultima_mensagem?.id ?? 0) < mensagem.id ? { ...c, ultima_mensagem: mensagem } : c,
        ) ?? lista,
    );
  }, []);

  const executar = useCallback(
    async (
      chamado: Chamado,
      otimista: Chamado,
      chamar: () => Promise<Chamado>,
      mensagem: (c: Chamado) => string,
      erroTitulo: string,
    ) => {
      setChamados((lista) => lista?.map((c) => (c.id === chamado.id ? otimista : c)) ?? lista);
      setDestaque(chamado.id);
      try {
        const atualizado = await chamar();
        atualizarNaLista(atualizado);
        notificar({ tipo: "sucesso", titulo: mensagem(atualizado) });
        return atualizado;
      } catch (e) {
        // A API recusou (ex.: outro técnico assumiu antes): volta como estava.
        setChamados((lista) => lista?.map((c) => (c.id === chamado.id ? chamado : c)) ?? lista);
        notificar({
          tipo: "erro",
          titulo: erroTitulo,
          descricao: e instanceof ApiError ? e.message : undefined,
        });
        void recarregar();
        return null;
      }
    },
    [atualizarNaLista, notificar, recarregar],
  );

  const alterarStatus = useCallback(
    (chamado: Chamado, status: StatusChamado) =>
      executar(
        chamado,
        { ...chamado, status },
        () => api.atualizarStatus(chamado.id, status),
        (c) => `${codigo(c.id)} agora está “${STATUS[c.status].rotulo}”`,
        "Não foi possível mudar o status",
      ),
    [executar],
  );

  const assumir = useCallback(
    (chamado: Chamado) =>
      executar(
        chamado,
        {
          ...chamado,
          status: chamado.status === "aberto" ? "em_andamento" : chamado.status,
          tecnico: usuario ?? chamado.tecnico,
        },
        () => api.assumir(chamado.id),
        (c) => `Você assumiu o ${codigo(c.id)}`,
        "Não foi possível assumir o chamado",
      ),
    [executar, usuario],
  );

  const valor = useMemo<Estado>(
    () => ({
      chamados,
      total,
      erro,
      carregando: chamados === null && erro === null,
      recarregar,
      atualizarNaLista,
      alterarStatus,
      assumir,
      zerarNaoLidas,
      registrarMensagem,
      destaque,
    }),
    [chamados, total, erro, recarregar, atualizarNaLista, alterarStatus, assumir, zerarNaoLidas, registrarMensagem, destaque],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
