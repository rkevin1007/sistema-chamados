"use client";

import { MailCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Botao, classeCampo, ErroFormulario } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

const classeLink = "font-semibold text-ligacao underline underline-offset-4";

export function FormEsqueci() {
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      await api.esqueciSenha(email.trim());
      setEnviado(true);
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Não foi possível enviar. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  // A mensagem é a mesma quando a conta não existe: assim ninguém descobre quem tem cadastro.
  if (enviado) {
    return (
      <div role="status">
        <MailCheck className="size-9 text-ligacao" strokeWidth={1.75} aria-hidden />
        <h1 className="mt-4 text-titulo font-bold tracking-tight">Veja seu e-mail</h1>
        <p className="mt-2 text-texto-2">
          Se houver uma conta com <span className="font-semibold text-texto wrap-anywhere">{email.trim()}</span>, enviamos um
          link para criar uma nova senha. Ele vale por 30 minutos.
        </p>
        <p className="mt-3 text-suave">Não chegou? Confira a caixa de spam ou se o endereço está certo.</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Botao variante="secundario" onClick={() => setEnviado(false)}>
            Tentar outro e-mail
          </Botao>
          <Link href="/" className={classeLink}>
            Voltar para o login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <h1 className="text-titulo font-bold tracking-tight">Esqueci minha senha</h1>
      <p className="mt-1.5 text-suave">Digite o e-mail da sua conta e enviamos um link para criar uma nova senha.</p>
      <form className="mt-6 space-y-5" onSubmit={enviar}>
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
        {erro && <ErroFormulario>{erro}</ErroFormulario>}
        <Botao type="submit" tamanho="lg" className="w-full" carregando={enviando}>
          Enviar link
        </Botao>
      </form>
      <p className="mt-5 text-suave">
        Lembrou?{" "}
        <Link href="/" className={classeLink}>
          Voltar para o login
        </Link>
      </p>
    </>
  );
}
