"use client";

import clsx from "clsx";
import { ArrowRight, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Tecla } from "@/components/ui";
import { definirPerfil, PERFIS, usePerfil, type Perfil } from "@/lib/perfil";

const ORDEM: Perfil[] = ["cliente", "tecnico", "admin"];

export function EscolherPerfil() {
  const router = useRouter();
  const atual = usePerfil();

  // Teclas 1, 2 e 3 entram direto no perfil.
  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      const perfil = ORDEM[Number(e.key) - 1];
      if (perfil && !e.ctrlKey && !e.metaKey) {
        definirPerfil(perfil);
        router.push(PERFIS[perfil].inicio);
      }
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [router]);

  function entrar(perfil: Perfil) {
    definirPerfil(perfil);
    router.push(PERFIS[perfil].inicio);
  }

  return (
    <div className="mt-14">
      <p className="mb-4 text-center text-[13px] text-suave">Escolha como quer entrar</p>
      <div className="grid gap-3 md:grid-cols-3">
        {ORDEM.map((perfil, i) => {
          const dados = PERFIS[perfil];
          return (
            <button
              key={perfil}
              onClick={() => entrar(perfil)}
              className="group relative flex flex-col rounded-xl border border-linha bg-elevado/50 p-5 text-left backdrop-blur transition hover:-translate-y-0.5 hover:border-borda-forte hover:bg-elevado focus-visible:outline-2 focus-visible:outline-destaque"
            >
              <div className="flex items-center gap-3">
                <span
                  className={clsx(
                    "flex size-9 items-center justify-center rounded-lg bg-gradient-to-br text-xs font-semibold text-white",
                    dados.cor,
                  )}
                >
                  {dados.iniciais}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-texto">{dados.rotulo}</span>
                  <span className="block text-xs text-suave">{dados.nome}</span>
                </span>
                <Tecla>{i + 1}</Tecla>
              </div>
              <p className="mt-4 text-[13px] leading-relaxed text-suave">{dados.descricao}</p>
              <ul className="mt-4 space-y-1.5 border-t border-linha pt-4">
                {dados.permissoes.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-xs text-texto-2">
                    <Check className="size-3.5 text-destaque" />
                    {p}
                  </li>
                ))}
              </ul>
              <span className="mt-auto flex items-center gap-1 pt-5 text-[13px] font-medium text-texto-2 transition group-hover:text-texto">
                {atual === perfil ? "Continuar" : "Entrar"}
                <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
