import type { Metadata } from "next";
import { Suspense } from "react";
import { DocumentoSkeleton, VerOrdem } from "./ver-ordem";

export const metadata: Metadata = { title: "Ordem de serviço" };

export default function PaginaOrdem() {
  return (
    <Suspense fallback={<DocumentoSkeleton />}>
      <VerOrdem />
    </Suspense>
  );
}
