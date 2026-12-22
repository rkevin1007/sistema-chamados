import type { Chamado, Usuario } from "./api";

// As etapas do trabalho da equipe. Cada uma tem uma tela e um item no menu lateral.

export type Etapa = "aguardando" | "meus" | "equipe" | "resolvidos";

export const ETAPAS: Record<Etapa, { rotulo: string; curto: string; href: string }> = {
  aguardando: { rotulo: "Aguardando", curto: "Aguardando", href: "/tecnico" },
  meus: { rotulo: "Meus atendimentos", curto: "Meus", href: "/tecnico/atendimentos" },
  equipe: { rotulo: "Com a equipe", curto: "Equipe", href: "/tecnico/equipe" },
  resolvidos: { rotulo: "Resolvidos", curto: "Resolvidos", href: "/tecnico/resolvidos" },
};

/** Em que etapa o chamado está, para quem está olhando. Reaberto continua com o mesmo técnico. */
export function etapaDe(chamado: Chamado, usuario: Usuario | null | undefined): Etapa {
  if (chamado.status === "resolvido") return "resolvidos";
  if (!chamado.tecnico) return "aguardando";
  return chamado.tecnico.id === usuario?.id ? "meus" : "equipe";
}

/** As duas telas do cliente: o que está em aberto e o que já terminou. */
export const TELAS_CLIENTE = {
  abertos: { rotulo: "Meus chamados", curto: "Chamados", href: "/cliente" },
  resolvidos: { rotulo: "Resolvidos", curto: "Resolvidos", href: "/cliente/resolvidos" },
};

export function telaDoCliente(chamado: Chamado | undefined) {
  return chamado?.status === "resolvido" ? TELAS_CLIENTE.resolvidos : TELAS_CLIENTE.abertos;
}

/** De quem é a vez na conversa. Sem nenhuma mensagem, quem começa é o técnico. */
export function vezDoTecnico(chamado: Chamado) {
  return !chamado.ultima_mensagem || chamado.ultima_mensagem.autor.perfil === "cliente";
}

/** O técnico escreveu por último: agora quem responde é o cliente. */
export function vezDoCliente(chamado: Chamado) {
  return chamado.status === "em_andamento" && !vezDoTecnico(chamado);
}

/**
 * Endereço do chamado aberto a partir de uma etapa. O "de" faz o Voltar levar à etapa certa.
 * alvo: rola até a conversa, ou já deixa o cursor no campo de resposta.
 */
export function linkDaEtapa(chamado: Chamado, alvo?: "conversa" | "responder") {
  return `/chamados/${chamado.id}?de=etapa${alvo ? `#${alvo}` : ""}`;
}
