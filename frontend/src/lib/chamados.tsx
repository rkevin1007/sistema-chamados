"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useToast } from "@/components/toast";
import { api, ApiError, type Chamado, type StatusChamado } from "./api";
import { codigo, STATUS } from "./format";
import { useAtualizacaoAutomatica } from "./hooks";

// Uma única lista de chamados compartilhada por todas as telas internas.
// Assim o menu lateral, a fila e o detalhe mostram sempre os mesmos dados.

type Estado = {
  chamados: Chamado[] | null;
  erro: ApiError | null;
  carregando: boolean;
  recarregar: () => Promise<void>;
  adicionar: (c: Chamado) => void;
  /** Muda o status na hora (sem esperar a API) e oferece "Desfazer". */
  alterarStatus: (c: Chamado, status: StatusChamado) => Promise<void>;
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
  const [chamados, setChamados] = useState<Chamado[] | null>(null);
  const [erro, setErro] = useState<ApiError | null>(null);
  const [destaque, setDestaque] = useState<number | null>(null);

  const recarregar = useCallback(async () => {
    try {
      setChamados(await api.listarChamados());
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e : new ApiError("desconhecido", String(e)));
    }
  }, []);

  useAtualizacaoAutomatica(recarregar, 15_000);

  const trocar = useCallback((novo: Chamado) => {
    setChamados((lista) => lista?.map((c) => (c.id === novo.id ? novo : c)) ?? lista);
  }, []);

  const adicionar = useCallback((novo: Chamado) => {
    setChamados((lista) => [...(lista ?? []), novo]);
    setDestaque(novo.id);
  }, []);

  const alterarStatus = useCallback(
    async function alterar(chamado: Chamado, status: StatusChamado, podeDesfazer = true) {
      if (chamado.status === status) return;
      const anterior = chamado.status;
      trocar({ ...chamado, status }); // atualização otimista
      setDestaque(chamado.id);
      try {
        const atualizado = await api.atualizarStatus(chamado.id, status);
        trocar(atualizado);
        notificar({
          tipo: "sucesso",
          titulo: `${codigo(chamado.id)} agora está “${STATUS[status].rotulo}”`,
          acao: podeDesfazer
            ? { rotulo: "Desfazer", aoClicar: () => void alterar(atualizado, anterior, false) }
            : undefined,
        });
      } catch (e) {
        trocar(chamado); // volta como estava
        notificar({
          tipo: "erro",
          titulo: "Não foi possível mudar o status",
          descricao: e instanceof ApiError ? e.message : undefined,
        });
      }
    },
    [trocar, notificar],
  );

  const valor = useMemo<Estado>(
    () => ({
      chamados,
      erro,
      carregando: chamados === null && erro === null,
      recarregar,
      adicionar,
      alterarStatus: (c, s) => alterarStatus(c, s),
      destaque,
    }),
    [chamados, erro, recarregar, adicionar, alterarStatus, destaque],
  );

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
