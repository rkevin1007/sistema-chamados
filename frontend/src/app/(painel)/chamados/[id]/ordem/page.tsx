import type { Metadata } from "next";
import { Suspense } from "react";
import { Pagina, Skeleton } from "@/components/ui";
import { PreencherOrdem } from "./preencher-ordem";

export const metadata: Metadata = { title: "Preencher ordem de serviço" };

export default function PaginaPreencherOrdem() {
  return (
    <Suspense
      fallback={
        <Pagina>
          <Skeleton className="h-96 w-full rounded-2xl" />
        </Pagina>
      }
    >
      <PreencherOrdem />
    </Suspense>
  );
}
