import type { Chamado, StatusChamado, Usuario } from "./api";

// Espelho das regras do back-end (app/services/chamados.py), só para a interface
// mostrar os botões certos. Quem decide de verdade é a API: se alguém burlar a
// tela, ela responde 403 ou 409.

export type Acao =
  | { tipo: "assumir"; rotulo: string; curta: string }
  | { tipo: "status"; status: StatusChamado; rotulo: string; curta: string };

const TRANSICOES: Record<StatusChamado, { para: StatusChamado; perfis: Usuario["perfil"][] }[]> = {
  aberto: [{ para: "em_andamento", perfis: ["tecnico", "admin"] }],
  em_andamento: [{ para: "resolvido", perfis: ["tecnico", "admin"] }],
  resolvido: [{ para: "aberto", perfis: ["admin"] }],
};

/** Para quais status este usuário pode levar o chamado agora. */
export function statusPermitidos(chamado: Chamado, usuario: Usuario | null | undefined) {
  if (!usuario || usuario.perfil === "cliente") return [];
  const outroTecnico =
    usuario.perfil === "tecnico" && chamado.tecnico !== null && chamado.tecnico.id !== usuario.id;
  if (outroTecnico) return [];
  return TRANSICOES[chamado.status]
    .filter((t) => t.perfis.includes(usuario.perfil))
    .map((t) => t.para);
}

/** O próximo passo natural do atendimento, para o botão principal. */
export function proximaAcao(chamado: Chamado, usuario: Usuario | null | undefined): Acao | null {
  if (!usuario || usuario.perfil === "cliente") return null;
  if (chamado.status === "aberto" && !chamado.tecnico) {
    return { tipo: "assumir", rotulo: "Assumir chamado", curta: "Assumir" };
  }
  const [para] = statusPermitidos(chamado, usuario);
  if (para === "em_andamento") {
    return { tipo: "status", status: para, rotulo: "Iniciar atendimento", curta: "Iniciar" };
  }
  if (para === "resolvido") {
    return { tipo: "status", status: para, rotulo: "Marcar como resolvido", curta: "Resolver" };
  }
  if (para === "aberto") return { tipo: "status", status: para, rotulo: "Reabrir", curta: "Reabrir" };
  return null;
}

/** Admin pode tirar o chamado de um técnico e assumir ele mesmo. */
export function podeRedistribuir(chamado: Chamado, usuario: Usuario | null | undefined) {
  return (
    usuario?.perfil === "admin" &&
    chamado.status !== "resolvido" &&
    chamado.tecnico !== null &&
    chamado.tecnico.id !== usuario.id
  );
}
