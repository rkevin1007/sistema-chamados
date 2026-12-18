"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { classeCampo } from "@/components/fundo-marca";
import { Botao } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

/** Cadastro público: sempre cria um cliente (técnicos e admins são criados pelo admin). */
export function FormCadastro() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (senha !== confirmacao) return setErro("As senhas não conferem.");
    setEnviando(true);
    setErro(null);
    try {
      await api.registrar({ nome: nome.trim(), email: email.trim(), senha });
      router.replace("/cliente");
      router.refresh();
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Não foi possível criar a conta.");
      setEnviando(false);
    }
  }

  return (
    <div className="rounded-2xl border border-linha bg-elevado/70 p-6 shadow-2xl shadow-sombra backdrop-blur">
      <h1 className="text-lg font-semibold text-texto">Criar conta</h1>
      <p className="mt-1 text-[13px] text-suave">
        Para clientes do provedor abrirem e acompanharem chamados.
      </p>

      <form className="mt-5 space-y-3" onSubmit={enviar}>
        <label className="block">
          <span className="mb-1 block text-xs text-suave">Nome completo</span>
          <input required minLength={3} autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} className={classeCampo} />
        </label>
        <label className="block">
          <span className="mb-1 block text-xs text-suave">Email</span>
          <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={classeCampo} />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs text-suave">Senha</span>
            <input
              required
              type="password"
              minLength={8}
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="8+ caracteres"
              className={classeCampo}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-suave">Repita a senha</span>
            <input
              required
              type="password"
              minLength={8}
              autoComplete="new-password"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              className={classeCampo}
            />
          </label>
        </div>

        {erro && (
          <p role="alert" className="rounded-lg border border-perigo/25 bg-perigo/[0.06] px-3 py-2 text-[13px] text-perigo">
            {erro}
          </p>
        )}

        <Botao type="submit" className="h-10 w-full" carregando={enviando}>
          Criar conta e entrar
        </Botao>
      </form>

      <p className="mt-4 text-center text-[13px] text-suave">
        Já tem conta?{" "}
        <Link href="/" className="font-medium text-destaque hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
