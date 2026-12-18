import type { Perfil } from "./api";

export type { Perfil };

/** Textos e cores de cada perfil. Quem está logado vem da API (GET /auth/me). */
export const PERFIS: Record<Perfil, { rotulo: string; inicio: string; descricao: string; cor: string }> =
  {
    cliente: {
      rotulo: "Cliente",
      inicio: "/cliente",
      descricao: "Abre chamados e acompanha o atendimento.",
      cor: "from-sky-400 to-blue-600",
    },
    tecnico: {
      rotulo: "Técnico",
      inicio: "/tecnico",
      descricao: "Assume chamados da fila e atualiza o status.",
      cor: "from-[#8d8cff] to-destaque-forte",
    },
    admin: {
      rotulo: "Administrador",
      inicio: "/admin",
      descricao: "Acompanha indicadores e gerencia usuários.",
      cor: "from-blue-500 to-indigo-700",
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
