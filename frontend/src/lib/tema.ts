"use client";

import { useSyncExternalStore } from "react";
import { CHAVE_TEMA } from "./tema-script";

export type Tema = "claro" | "escuro";

const ouvintes = new Set<() => void>();

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => ouvintes.delete(ouvinte);
}

/** Tema atual. `undefined` enquanto a página é montada no servidor. */
export function useTema(): Tema | undefined {
  return useSyncExternalStore<Tema | undefined>(
    assinar,
    () => (document.documentElement.classList.contains("dark") ? "escuro" : "claro"),
    () => undefined,
  );
}

export function definirTema(tema: Tema) {
  const raiz = document.documentElement;
  raiz.classList.add("trocando-tema");
  raiz.classList.toggle("dark", tema === "escuro");
  localStorage.setItem(CHAVE_TEMA, tema);
  ouvintes.forEach((o) => o());
  setTimeout(() => raiz.classList.remove("trocando-tema"), 250);
}

export function alternarTema() {
  definirTema(document.documentElement.classList.contains("dark") ? "claro" : "escuro");
}
