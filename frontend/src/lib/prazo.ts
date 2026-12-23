import type { Chamado } from "./api";

const MINUTO = 60_000;

/** "40 minutos", "3 horas", "2 dias". */
function duracao(ms: number) {
  const contar = (n: number, singular: string) => `${n} ${singular}${n === 1 ? "" : "s"}`;
  const minutos = Math.max(1, Math.round(ms / MINUTO));
  if (minutos < 60) return contar(minutos, "minuto");
  const horas = Math.floor(minutos / 60);
  return horas < 48 ? contar(horas, "hora") : contar(Math.floor(horas / 24), "dia");
}

export type SituacaoPrazo = { nivel: "em_dia" | "perto" | "vencido"; texto: string };

/**
 * Como está o prazo de um chamado em aberto. "perto" = falta menos de um quarto do tempo total.
 * null para os resolvidos e enquanto o relógio da tela não começou.
 */
export function situacaoDoPrazo(chamado: Chamado, agora: number | null): SituacaoPrazo | null {
  if (agora === null || chamado.status === "resolvido") return null;
  const prazo = Date.parse(chamado.prazo);
  const falta = prazo - agora;
  if (falta < 0) return { nivel: "vencido", texto: `venceu há ${duracao(-falta)}` };
  const perto = falta < (prazo - Date.parse(chamado.criado_em)) / 4;
  return { nivel: perto ? "perto" : "em_dia", texto: `vence em ${duracao(falta)}` };
}

export const COR_PRAZO: Record<SituacaoPrazo["nivel"], string> = {
  em_dia: "text-texto-2",
  perto: "text-alerta",
  vencido: "text-perigo",
};
