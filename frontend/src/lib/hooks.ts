"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { api, type StatusApi } from "./api";

/** Executa `carregar` agora, a cada `intervalo` ms e sempre que a aba volta a ficar visível. */
export function useAtualizacaoAutomatica(carregar: () => void, intervalo: number) {
  useEffect(() => {
    carregar();
    const timer = setInterval(carregar, intervalo);
    const aoVoltar = () => {
      if (document.visibilityState === "visible") carregar();
    };
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [carregar, intervalo]);
}

/** Saúde da API (GET /status), conferida a cada 30 s. */
export function useStatusApi() {
  const [estado, setEstado] = useState<
    { tipo: "verificando" } | { tipo: "online"; dados: StatusApi } | { tipo: "offline" }
  >({ tipo: "verificando" });

  const verificar = useCallback(async () => {
    try {
      setEstado({ tipo: "online", dados: await api.status() });
    } catch {
      setEstado({ tipo: "offline" });
    }
  }, []);

  useAtualizacaoAutomatica(verificar, 30_000);
  return estado;
}

/** Atalho de teclado de uma tecla (ignorado enquanto se digita em um campo). */
export function useAtalho(tecla: string, acao: () => void, ativo = true) {
  useEffect(() => {
    if (!ativo) return;
    function aoTeclar(e: KeyboardEvent) {
      const alvo = e.target as HTMLElement;
      const digitando =
        alvo.tagName === "INPUT" || alvo.tagName === "TEXTAREA" || alvo.isContentEditable;
      if (digitando || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.toLowerCase() === tecla) {
        e.preventDefault();
        acao();
      }
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [tecla, acao, ativo]);
}

// ---------------------------------------------------------------------------
// Relógio compartilhado para "aberto há 5 min". Atualiza a cada 30 s.
// No servidor devolve null, porque a hora só deve ser lida no navegador.

const PASSO_RELOGIO = 30_000;

function assinarRelogio(aoMudar: () => void) {
  const timer = setInterval(aoMudar, PASSO_RELOGIO);
  return () => clearInterval(timer);
}

export function useAgora(): number | null {
  return useSyncExternalStore<number | null>(
    assinarRelogio,
    () => Math.floor(Date.now() / PASSO_RELOGIO) * PASSO_RELOGIO,
    () => null,
  );
}

/** Devolve o valor só depois de `atraso` ms sem mudanças (evita uma requisição por tecla). */
export function useAtrasado<T>(valor: T, atraso = 300): T {
  const [atrasado, setAtrasado] = useState(valor);
  useEffect(() => {
    const timer = setTimeout(() => setAtrasado(valor), atraso);
    return () => clearTimeout(timer);
  }, [valor, atraso]);
  return atrasado;
}

/** Executa `carregar` ao montar e toda vez que a função mudar (ex.: filtros novos). */
export function useCarregar(carregar: () => void) {
  useEffect(() => {
    carregar();
  }, [carregar]);
}

// ---------------------------------------------------------------------------
// Tela larga o bastante para mostrar a fila e o chamado lado a lado.

const TELA_LARGA = "(min-width: 64rem)";

function assinarTela(aoMudar: () => void) {
  const consulta = window.matchMedia(TELA_LARGA);
  consulta.addEventListener("change", aoMudar);
  return () => consulta.removeEventListener("change", aoMudar);
}

export function useTelaLarga() {
  return useSyncExternalStore(
    assinarTela,
    () => window.matchMedia(TELA_LARGA).matches,
    () => false,
  );
}
