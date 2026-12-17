// Sem "use client": este arquivo é lido pelo layout no servidor.

export const CHAVE_TEMA = "chamados:tema";

/**
 * Script que roda antes da página aparecer (fica no <head> do layout).
 * Aplica o tema salvo, ou o do sistema operacional, para a tela não "piscar".
 */
export const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem("${CHAVE_TEMA}");var e=t?t==="escuro":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",e)}catch(_){}})()`;
