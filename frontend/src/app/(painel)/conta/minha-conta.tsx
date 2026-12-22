"use client";

import { TrocarSenha } from "@/components/nova-senha";
import { Avatar } from "@/components/pessoa";
import { useToast } from "@/components/toast";
import { CabecalhoPagina, Folha, Pagina } from "@/components/ui";
import { formatarDiaCurto } from "@/lib/format";
import { PERFIS } from "@/lib/perfil";
import { useUsuario } from "@/lib/sessao";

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
