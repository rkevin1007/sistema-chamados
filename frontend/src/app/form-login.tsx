"use client";

import { ArrowRight, Headset, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { classeCampo } from "@/components/fundo-marca";
import { Botao } from "@/components/ui";
import { api, ApiError, type Perfil } from "@/lib/api";
import { PERFIS } from "@/lib/perfil";

// Contas criadas pelo script de seed (python -m app.seed). Só para demonstração.
const CONTAS_DEMO: { perfil: Perfil; email: string; icone: typeof UserRound }[] = [
  { perfil: "cliente", email: "cliente@demo.com", icone: UserRound },
  { perfil: "tecnico", email: "tecnico@demo.com", icone: Headset },
  { perfil: "admin", email: "admin@demo.com", icone: ShieldCheck },
];
const SENHA_DEMO = "demo12345";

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
        proximo?.startsWith("/") && !proximo.startsWith("//") ? proximo : PERFIS[usuario.perfil].inicio;
      router.replace(destino);
      router.refresh();
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Não foi possível entrar.");
      setEnviando(null);
    }
  }

  return (
    <div className="rounded-2xl border border-linha bg-elevado/70 p-6 shadow-2xl shadow-sombra backdrop-blur">
      <h2 className="text-lg font-semibold text-texto">Entrar</h2>
      <p className="mt-1 text-[13px] text-suave">Use seu email e senha.</p>

      <form
        className="mt-5 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void entrar(email.trim(), senha, "form");
        }}
      >
        <label className="block">
          <span className="mb-1 block text-xs text-suave">Email</span>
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
        <label className="block">
          <span className="mb-1 block text-xs text-suave">Senha</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            className={classeCampo}
          />
        </label>

        {erro && (
          <p role="alert" className="rounded-lg border border-perigo/25 bg-perigo/[0.06] px-3 py-2 text-[13px] text-perigo">
            {erro}
          </p>
        )}

        <Botao type="submit" className="h-10 w-full" carregando={enviando === "form"} disabled={!!enviando}>
          Entrar
          <ArrowRight className="size-4" />
        </Botao>
      </form>

      <p className="mt-4 text-center text-[13px] text-suave">
        Ainda não tem conta?{" "}
        <Link href="/cadastro" className="font-medium text-destaque hover:underline">
          Criar conta de cliente
        </Link>
      </p>

      <div className="mt-6 border-t border-linha pt-5">
        <p className="text-xs font-medium text-suave">Contas de demonstração</p>
        <p className="mt-0.5 text-xs text-apagado">Entre com um clique para conhecer cada perfil.</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {CONTAS_DEMO.map(({ perfil, email: emailDemo, icone: Icone }) => (
            <Botao
              key={perfil}
              variante="secundario"
              className="h-auto flex-col gap-1 py-2.5"
              carregando={enviando === perfil}
              disabled={!!enviando}
              onClick={() => void entrar(emailDemo, SENHA_DEMO, perfil)}
            >
              {enviando !== perfil && <Icone className="size-4 text-destaque" />}
              <span className="text-xs">{PERFIS[perfil].rotulo}</span>
            </Botao>
          ))}
        </div>
      </div>
    </div>
  );
}
