import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";

export const metadata: Metadata = { title: "Página não encontrada" };

/** Endereço que não existe. O início leva cada pessoa para a própria área, ou para o login. */
export default function NaoEncontrada() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sobre-azul bg-barra px-5 py-4 sm:px-10">
        <Logo />
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-5 py-12 text-center">
        <h1 className="text-titulo font-bold tracking-tight text-balance">Esta página não existe</h1>
        <p className="mt-2 max-w-[42ch] text-suave">
          O endereço pode ter sido digitado errado, ou a página mudou de lugar. Seus chamados continuam guardados.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex h-12 items-center rounded-lg bg-destaque px-6 font-semibold text-white transition-opacity hover:opacity-90"
        >
          Voltar ao início
        </Link>
      </main>
    </div>
  );
}
