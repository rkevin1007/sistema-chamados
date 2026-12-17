"use client";

import { useSyncExternalStore } from "react";
import type { Chamado } from "./api";

// O back-end ainda não tem login. O perfil escolhido fica salvo no navegador
// (localStorage). Quando a autenticação existir na API, este arquivo é o único
// lugar que precisa mudar.

export type Perfil = "cliente" | "tecnico" | "admin";

export const PERFIS: Record<
  Perfil,
  {
    rotulo: string;
    nome: string;
    iniciais: string;
    inicio: string;
    descricao: string;
    permissoes: string[];
    cor: string;
  }
> = {
  cliente: {
    rotulo: "Cliente",
    nome: "Maria Souza",
    iniciais: "MS",
    inicio: "/cliente",
    descricao: "Abre chamados quando a internet tem problema e acompanha o atendimento.",
    permissoes: ["Abrir chamados", "Acompanhar os próprios chamados"],
    cor: "from-sky-400 to-blue-600",
  },
  tecnico: {
    rotulo: "Técnico",
    nome: "Carlos Lima",
    iniciais: "CL",
    inicio: "/tecnico",
    descricao: "Recebe a fila de chamados, inicia o atendimento e marca como resolvido.",
    permissoes: ["Fila por prioridade", "Busca rápida (Ctrl K)", "Atualizar status"],
    cor: "from-[#8d8cff] to-destaque-forte",
  },
  admin: {
    rotulo: "Administrador",
    nome: "Ana Ribeiro",
    iniciais: "AR",
    inicio: "/admin",
    descricao: "Acompanha indicadores e relatórios de todos os chamados do provedor.",
    permissoes: ["Indicadores e relatórios", "Atender a fila", "Exportar CSV"],
    cor: "from-blue-500 to-indigo-700",
  },
};

const CHAVE_PERFIL = "chamados:perfil";
const CHAVE_MEUS = "chamados:meus";

const ouvintes = new Set<() => void>();

function avisar() {
  ouvintes.forEach((ouvinte) => ouvinte());
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  const aoMudarEmOutraAba = (e: StorageEvent) => {
    if (e.key === CHAVE_PERFIL || e.key === CHAVE_MEUS) ouvinte();
  };
  window.addEventListener("storage", aoMudarEmOutraAba);
  return () => {
    ouvintes.delete(ouvinte);
    window.removeEventListener("storage", aoMudarEmOutraAba);
  };
}

function ehPerfil(valor: string | null): valor is Perfil {
  return valor === "cliente" || valor === "tecnico" || valor === "admin";
}

/**
 * Perfil ativo.
 * - `undefined`: ainda carregando (renderização no servidor)
 * - `null`: nenhum perfil escolhido
 */
export function usePerfil(): Perfil | null | undefined {
  return useSyncExternalStore(
    assinar,
    () => {
      const valor = localStorage.getItem(CHAVE_PERFIL);
      return ehPerfil(valor) ? valor : null;
    },
    () => undefined,
  );
}

export function definirPerfil(perfil: Perfil | null) {
  if (perfil) localStorage.setItem(CHAVE_PERFIL, perfil);
  else localStorage.removeItem(CHAVE_PERFIL);
  avisar();
}

// ---------------------------------------------------------------------------
// "Meus chamados" do cliente.
// A API não guarda quem abriu o chamado, então o navegador lembra os chamados
// abertos aqui. Guardamos id + data de criação porque a API reinicia os ids
// quando é reiniciada (os dados ficam em memória).

type Registro = { id: number; criado_em: string };

let cacheBruto: string | null = null;
let cacheLista: Registro[] = [];

function lerMeus(): Registro[] {
  const bruto = localStorage.getItem(CHAVE_MEUS);
  if (bruto !== cacheBruto) {
    cacheBruto = bruto;
    try {
      cacheLista = bruto ? (JSON.parse(bruto) as Registro[]) : [];
    } catch {
      cacheLista = [];
    }
  }
  return cacheLista;
}

/** Chamados abertos neste navegador. `undefined` enquanto carrega. */
export function useMeusChamados(): Registro[] | undefined {
  return useSyncExternalStore<Registro[] | undefined>(assinar, lerMeus, () => undefined);
}

export function registrarMeuChamado(chamado: Chamado) {
  const lista = [...lerMeus(), { id: chamado.id, criado_em: chamado.criado_em }];
  localStorage.setItem(CHAVE_MEUS, JSON.stringify(lista));
  avisar();
}

export function ehMeuChamado(registros: Registro[], chamado: Chamado) {
  return registros.some((r) => r.id === chamado.id && r.criado_em === chamado.criado_em);
}
