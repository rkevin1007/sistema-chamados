import type { Perfil } from "./api";

export type { Perfil };

/** Textos de cada perfil. Quem está logado vem da API (GET /auth/me). */
export const PERFIS: Record<Perfil, { rotulo: string; inicio: string; descricao: string }> = {
  cliente: {
    rotulo: "Cliente",
    inicio: "/cliente",
    descricao: "Abre chamados e acompanha o atendimento",
  },
  tecnico: {
    rotulo: "Técnico",
    inicio: "/tecnico",
    descricao: "Assume chamados da fila e resolve",
  },
  admin: {
    rotulo: "Administrador",
    inicio: "/admin",
    descricao: "Vê os indicadores e gerencia usuários",
  },
};

/** "Maria Souza" -> "MS" */
export function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/);
  return ((partes[0]?.[0] ?? "") + (partes.length > 1 ? partes.at(-1)![0] : "")).toUpperCase();
}

export function primeiroNome(nome: string) {
  return nome.trim().split(/\s+/)[0];
}
