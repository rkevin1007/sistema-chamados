"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CampoEndereco, CampoTelefone } from "@/components/campos-contato";
import { CampoSenha } from "@/components/campo-senha";
import { Botao, classeCampo, ErroFormulario } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

/** Cadastro público: sempre cria um cliente (técnicos e admins são criados pelo admin). */
export function FormCadastro() {
  const router = useRouter();
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [endereco, setEndereco] = useState("");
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
      await api.registrar({ nome: nome.trim(), email: email.trim(), telefone, endereco: endereco.trim(), senha });
      router.replace("/cliente");
      router.refresh();
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Não foi possível criar a conta.");
      setEnviando(false);
    }
  }

  return (
    <>
      <h1 className="text-titulo font-bold tracking-tight">Criar conta</h1>
      <p className="mt-1.5 text-suave">Para clientes do provedor abrirem e acompanharem chamados.</p>

      <form className="mt-6 space-y-5" onSubmit={enviar}>
        <label className="block">
          <span className="mb-1.5 block font-semibold">Nome completo</span>
          <input required minLength={3} autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} className={classeCampo} />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-semibold">Email</span>
          <input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={classeCampo} />
        </label>
        <CampoTelefone valor={telefone} aoMudar={setTelefone} opcional />
        <CampoEndereco valor={endereco} aoMudar={setEndereco} opcional />
        <CampoSenha
          rotulo="Senha"
          required
          minLength={8}
          autoComplete="new-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          placeholder="Pelo menos 8 caracteres"
        />
        <CampoSenha
          rotulo="Repita a senha"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirmacao}
          onChange={(e) => setConfirmacao(e.target.value)}
        />

        {erro && <ErroFormulario>{erro}</ErroFormulario>}

        <Botao type="submit" tamanho="lg" className="w-full" carregando={enviando}>
          Criar conta e entrar
        </Botao>
      </form>

      <p className="mt-3 text-suave">
        Já tem conta?{" "}
        <Link href="/" className="inline-block py-2.5 font-semibold text-ligacao underline underline-offset-4">
          Entrar
        </Link>
      </p>
    </>
  );
}
