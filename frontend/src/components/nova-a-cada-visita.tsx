"use client";

import { Fragment, useEffect, useState } from "react";

/**
 * O Next guarda a página anterior escondida, com tudo o que foi digitado, para voltar mais rápido.
 * Em formulários isso atrapalha: o login reabriria com a senha e o novo chamado, com o texto já enviado.
 * Ao esconder a página, o React roda a limpeza do efeito; aí a key muda e o conteúdo recomeça do zero.
 */
export function NovaACadaVisita({ children }: { children: React.ReactNode }) {
  const [visita, setVisita] = useState(0);
  useEffect(() => () => setVisita((n) => n + 1), []);
  return <Fragment key={visita}>{children}</Fragment>;
}
