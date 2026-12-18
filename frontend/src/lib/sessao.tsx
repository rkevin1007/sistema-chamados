"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { api, ApiError, type Usuario } from "./api";
import { useCarregar } from "./hooks";

type Estado = {
  /** undefined enquanto carrega; null se não há sessão. */
  usuario: Usuario | null | undefined;
  erro: ApiError | null;
  sair: () => Promise<void>;
  recarregar: () => Promise<void>;
};

const Contexto = createContext<Estado | null>(null);

/** Carrega o usuário logado (GET /auth/me) uma vez e compartilha com todas as telas. */
export function SessaoProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [usuario, setUsuario] = useState<Usuario | null | undefined>(undefined);
  const [erro, setErro] = useState<ApiError | null>(null);

  const recarregar = useCallback(async () => {
    try {
      setUsuario(await api.eu());
      setErro(null);
    } catch (e) {
      if (e instanceof ApiError && e.tipo === "nao_autenticado") setUsuario(null);
      else setErro(e instanceof ApiError ? e : new ApiError("desconhecido", String(e)));
    }
  }, []);

  // Busca o usuário logado assim que o painel abre.
  useCarregar(recarregar);

  const sair = useCallback(async () => {
    await api.sair().catch(() => undefined);
    setUsuario(null);
    router.replace("/");
    router.refresh();
  }, [router]);

  const valor = useMemo(() => ({ usuario, erro, sair, recarregar }), [usuario, erro, sair, recarregar]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useSessao() {
  const estado = useContext(Contexto);
  if (!estado) throw new Error("useSessao precisa estar dentro de <SessaoProvider>");
  return estado;
}

/** Atalho para o usuário logado (só use dentro de telas protegidas, já com a sessão carregada). */
export function useUsuario() {
  return useSessao().usuario;
}
