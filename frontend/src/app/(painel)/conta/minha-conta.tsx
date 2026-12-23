"use client";

import { useState } from "react";
import { CampoEndereco, CampoTelefone } from "@/components/campos-contato";
import { TrocarSenha } from "@/components/nova-senha";
import { Avatar } from "@/components/pessoa";
import { useToast } from "@/components/toast";
import { Botao, CabecalhoPagina, classeCampo, ErroFormulario, Folha, Pagina } from "@/components/ui";
import { api, ApiError, type Usuario } from "@/lib/api";
import { formatarDiaCurto } from "@/lib/format";
import { PERFIS } from "@/lib/perfil";
import { useSessao, useUsuario } from "@/lib/sessao";

/** Contato que o técnico vê ao abrir um chamado. */
function MeusDados({ usuario }: { usuario: Usuario }) {
  const { recarregar } = useSessao();
  const notificar = useToast();
  const [nome, setNome] = useState(usuario.nome);
  const [telefone, setTelefone] = useState(usuario.telefone ?? "");
  const [endereco, setEndereco] = useState(usuario.endereco ?? "");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const ehCliente = usuario.perfil === "cliente";

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      const dados = { nome: nome.trim(), telefone };
      await api.atualizarMeusDados(ehCliente ? { ...dados, endereco: endereco.trim() } : dados);
      await recarregar();
      notificar({ tipo: "sucesso", titulo: "Dados salvos" });
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Não foi possível salvar. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-6 space-y-5">
      <label className="block">
        <span className="mb-1.5 block font-semibold">Nome completo</span>
        <input
          required
          minLength={3}
          maxLength={100}
          autoComplete="name"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          className={classeCampo}
        />
      </label>
      <CampoTelefone valor={telefone} aoMudar={setTelefone} opcional />
      {ehCliente && <CampoEndereco valor={endereco} aoMudar={setEndereco} opcional />}
      {erro && <ErroFormulario>{erro}</ErroFormulario>}
      <Botao type="submit" tamanho="lg" carregando={enviando}>
        Salvar dados
      </Botao>
    </form>
  );
}

export function MinhaConta() {
  const usuario = useUsuario();
  const notificar = useToast();
  if (!usuario) return null;
  return (
    <Pagina>
      <CabecalhoPagina titulo="Sua conta" />
      <Folha className="mt-7 grid gap-x-16 gap-y-8 p-5 sm:p-8 lg:grid-cols-2">
        <section className="max-w-md">
          <div className="flex items-center gap-4">
            <Avatar nome={usuario.nome} tamanho="lg" />
            <div className="min-w-0">
              <p className="truncate text-sub font-bold">{usuario.nome}</p>
              <p className="truncate text-suave">{usuario.email}</p>
            </div>
          </div>
          <p className="mt-4 text-texto-2">
            {PERFIS[usuario.perfil].rotulo} desde {formatarDiaCurto(usuario.criado_em)}
            {usuario.plano && `, plano ${usuario.plano}`}
          </p>
          <MeusDados usuario={usuario} />
        </section>
        <section className="max-w-md max-lg:border-t max-lg:border-linha max-lg:pt-7">
          <h2 className="text-sub font-bold">Trocar senha</h2>
          <p className="mt-1 mb-5 text-suave">Você continua conectado aqui e sai de todos os outros aparelhos.</p>
          <TrocarSenha
            aoTrocar={() =>
              notificar({ tipo: "sucesso", titulo: "Senha trocada", descricao: "Use a nova senha da próxima vez que entrar." })
            }
          />
        </section>
      </Folha>
    </Pagina>
  );
}
