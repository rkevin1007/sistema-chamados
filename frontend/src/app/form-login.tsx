"use client";

import { ChevronRight, Headset, Loader2, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CampoSenha } from "@/components/campo-senha";
import { Botao, classeCampo, ErroFormulario } from "@/components/ui";
import { api, ApiError, type Perfil } from "@/lib/api";
import { PERFIS } from "@/lib/perfil";

// Contas criadas pelo script de seed (python -m app.seed). Só para demonstração.
const CONTAS_DEMO: { perfil: Perfil; email: string; icone: typeof UserRound }[] = [
  { perfil: "cliente", email: "cliente@demo.com", icone: UserRound },
  { perfil: "tecnico", email: "tecnico@demo.com", icone: Headset },
  { perfil: "admin", email: "admin@demo.com", icone: ShieldCheck },
];
const SENHA_DEMO = "demo12345";
// A imagem de produção é gerada com "0" (veja o Dockerfile), e os botões somem.
const MOSTRAR_DEMO = process.env.NEXT_PUBLIC_CONTAS_DEMO !== "0";

export function FormLogin() {
  const router = useRouter();
  const proximo = useSearchParams().get("proximo");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [enviando, setEnviando] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function entrar(emailLogin: string, senhaLogin: string, origem: string) {
    setEnviando(origem);
    setErro(null);
    try {
      const { usuario } = await api.login(emailLogin, senhaLogin);
      // Só segue o "proximo" se for um caminho interno (evita redirecionar para outro site).
      const destino =
        proximo && /^\/(?![\\/])/.test(proximo) ? proximo : PERFIS[usuario.perfil].inicio;
      router.replace(destino);
      router.refresh();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Não foi possível entrar.");
      setEnviando(null);
    }
  }

  return (
    <>
      <h1 className="text-titulo font-bold tracking-tight">Entrar</h1>

      <form
        className="mt-6 space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void entrar(email.trim(), senha, "form");
        }}
      >
        <label className="block">
          <span className="mb-1.5 block font-semibold">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="voce@email.com"
            className={classeCampo}
          />
        </label>
        <CampoSenha
          rotulo="Senha"
          required
          autoComplete="current-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />

        <p className="-mt-2 text-right">
          <Link href="/esqueci-senha" className="font-semibold text-ligacao underline underline-offset-4">
            Esqueci minha senha
          </Link>
        </p>

        {erro && <ErroFormulario>{erro}</ErroFormulario>}

        <Botao type="submit" tamanho="lg" className="w-full" carregando={enviando === "form"} disabled={!!enviando}>
          Entrar
        </Botao>
      </form>

      <p className="mt-5 text-suave">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-semibold text-ligacao underline underline-offset-4">
          Criar conta de cliente
        </Link>
      </p>

      {MOSTRAR_DEMO && (
        <section className="mt-9 border-t border-linha pt-7">
          <h2 className="font-bold">Só quer conhecer?</h2>
          <p className="mt-0.5 text-suave">Entre com um clique em uma conta de demonstração.</p>
          <ul className="mt-3 divide-y divide-linha overflow-hidden rounded-2xl bg-folha">
            {CONTAS_DEMO.map(({ perfil, email: emailDemo, icone: Icone }) => (
              <li key={perfil}>
                <button
                  type="button"
                  disabled={!!enviando}
                  onClick={() => void entrar(emailDemo, SENHA_DEMO, perfil)}
                  className="flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors -outline-offset-2 hover:bg-hover disabled:opacity-60"
                >
                  {enviando === perfil ? (
                    <Loader2 className="size-5 shrink-0 animate-spin text-ligacao" aria-hidden />
                  ) : (
                    <Icone className="size-5 shrink-0 text-ligacao" aria-hidden />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{PERFIS[perfil].rotulo}</span>
                    <span className="block text-nota text-suave">{PERFIS[perfil].descricao}</span>
                  </span>
                  <ChevronRight className="size-4.5 shrink-0 text-suave" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
