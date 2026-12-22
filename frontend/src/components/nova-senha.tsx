"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { CampoSenha } from "./campo-senha";
import { Botao, ErroFormulario } from "./ui";

/** Os dois campos de nova senha, com a conferência. Usado em toda tela que cria uma senha. */
export function FormNovaSenha({
  botao,
  children,
  aoEnviar,
}: {
  botao: string;
  /** Campos antes da nova senha (ex.: a senha atual). */
  children?: React.ReactNode;
  /** Se der erro, a mensagem da API aparece no formulário. */
  aoEnviar: (nova: string) => Promise<void>;
}) {
  const [nova, setNova] = useState("");
  const [repetida, setRepetida] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (nova !== repetida) return setErro("As senhas não conferem.");
    setEnviando(true);
    setErro(null);
    try {
      await aoEnviar(nova);
      setNova("");
      setRepetida("");
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Não foi possível salvar a senha. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={enviar}>
      {children}
      <CampoSenha
        rotulo="Nova senha"
        required
        minLength={8}
        maxLength={128}
        autoComplete="new-password"
        value={nova}
        onChange={(e) => setNova(e.target.value)}
        placeholder="Pelo menos 8 caracteres"
      />
      <CampoSenha
        rotulo="Repita a nova senha"
        required
        minLength={8}
        maxLength={128}
        autoComplete="new-password"
        value={repetida}
        onChange={(e) => setRepetida(e.target.value)}
      />
      {erro && <ErroFormulario>{erro}</ErroFormulario>}
      <Botao type="submit" tamanho="lg" carregando={enviando}>
        {botao}
      </Botao>
    </form>
  );
}

/** Troca a própria senha, informando a atual (ou a provisória). */
export function TrocarSenha({
  rotuloAtual = "Senha atual",
  botao = "Trocar senha",
  aoTrocar,
}: {
  rotuloAtual?: string;
  botao?: string;
  aoTrocar: () => void;
}) {
  const [atual, setAtual] = useState("");
  return (
    <FormNovaSenha
      botao={botao}
      aoEnviar={async (nova) => {
        await api.trocarSenha(atual, nova);
        setAtual("");
        aoTrocar();
      }}
    >
      <CampoSenha
        rotulo={rotuloAtual}
        required
        autoComplete="current-password"
        value={atual}
        onChange={(e) => setAtual(e.target.value)}
      />
    </FormNovaSenha>
  );
}
