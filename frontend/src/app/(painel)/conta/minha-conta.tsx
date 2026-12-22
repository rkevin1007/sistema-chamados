"use client";

import { useState } from "react";
import { TrocarSenha } from "@/components/nova-senha";
import { Avatar } from "@/components/pessoa";
import { useToast } from "@/components/toast";
import { CabecalhoPagina, Folha, Interruptor, Pagina } from "@/components/ui";
import { api, type Usuario } from "@/lib/api";
import { formatarDiaCurto } from "@/lib/format";
import { PERFIS } from "@/lib/perfil";
import { useSessao, useUsuario } from "@/lib/sessao";

export function MinhaConta() {
  const usuario = useUsuario();
  const notificar = useToast();
  if (!usuario) return null;
  return (
    <Pagina>
      <CabecalhoPagina titulo="Sua conta" />
      <Folha className="mt-7 grid gap-x-12 gap-y-8 p-5 sm:p-8 lg:grid-cols-[1fr_1.2fr]">
        <section>
          <div className="flex items-center gap-4">
            <Avatar nome={usuario.nome} tamanho="lg" />
            <div className="min-w-0">
              <p className="truncate text-sub font-bold">{usuario.nome}</p>
              <p className="truncate text-suave">{usuario.email}</p>
            </div>
          </div>
          <p className="mt-4 text-texto-2">
            {PERFIS[usuario.perfil].rotulo} desde {formatarDiaCurto(usuario.criado_em)}
          </p>
          <AvisosEmail usuario={usuario} />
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

function AvisosEmail({ usuario }: { usuario: Usuario }) {
  const [ligado, setLigado] = useState(usuario.avisos_email);
  const notificar = useToast();
  const { recarregar } = useSessao();

  async function mudar() {
    const novo = !ligado;
    setLigado(novo); // a chave responde na hora e volta se a API recusar
    try {
      await api.definirAvisos(novo);
      recarregar();
    } catch (e) {
      setLigado(!novo);
      notificar({ tipo: "erro", titulo: "Não foi possível mudar", descricao: (e as Error).message });
    }
  }

  return (
    <div className="mt-6 border-t border-linha pt-4">
      <Interruptor ligado={ligado} rotulo="Avisos por e-mail" aoMudar={mudar}>
        <span className="text-corpo font-bold">Avisos por e-mail</span>
      </Interruptor>
      <p className="max-w-[44ch] text-texto-2">
        {usuario.perfil === "cliente"
          ? "Quando um técnico assumir ou resolver seu chamado, e quando houver mensagem que você ainda não leu."
          : "Quando um cliente escrever e você ainda não tiver lido no site."}
      </p>
    </div>
  );
}
