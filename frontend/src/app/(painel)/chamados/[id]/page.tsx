import type { Metadata } from "next";
import { Suspense } from "react";
import { DetalheChamado, DetalheChamadoSkeleton } from "./detalhe-chamado";

export const metadata: Metadata = { title: "Chamado" };

export default function PaginaChamado() {
  // O id vem da URL; o Suspense mostra o esqueleto enquanto ele é lido.
  return (
    <Suspense fallback={<DetalheChamadoSkeleton />}>
      <DetalheChamado />
    </Suspense>
  );
}
