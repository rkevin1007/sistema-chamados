"use client";

import clsx from "clsx";
import { SearchX, UserPlus, Users, X } from "lucide-react";
import { useCallback, useState } from "react";
import { CampoBusca } from "@/components/filtros";
import { Paginacao } from "@/components/paginacao";
import { Avatar } from "@/components/pessoa";
import { useToast } from "@/components/toast";
import { BarraPagina, Botao, EstadoVazio, ErroApi, Skeleton } from "@/components/ui";
import { api, ApiError, type Pagina, type Perfil, type Usuario } from "@/lib/api";
import { formatarData } from "@/lib/format";
import { useAtrasado, useCarregar } from "@/lib/hooks";
import { PERFIS } from "@/lib/perfil";
import { useUsuario } from "@/lib/sessao";

const TAMANHO = 20;
const ABAS: { valor: Perfil | undefined; rotulo: string }[] = [
  { valor: undefined, rotulo: "Todos" },
  { valor: "cliente", rotulo: "Clientes" },
  { valor: "tecnico", rotulo: "Técnicos" },
  { valor: "admin", rotulo: "Administradores" },
];

/** Gestão de usuários do admin: lista, cria técnicos e ativa/desativa contas. */
export function GestaoUsuarios() {
  const eu = useUsuario();
  const notificar = useToast();
  const [perfil, setPerfil] = useState<Perfil | undefined>();
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const [criando, setCriando] = useState(false);
  const buscaAtrasada = useAtrasado(busca.trim());

  const chave = JSON.stringify({ perfil, busca: buscaAtrasada, pagina });
  const [carga, setCarga] = useState<{ chave: string; dados: Pagina<Usuario> } | null>(null);
  const [erro, setErro] = useState<ApiError | null>(null);
  const resultado = carga?.dados ?? null;
  const carregando = carga?.chave !== chave;

  const carregar = useCallback(async () => {
    const filtros = JSON.parse(chave);
    try {
      const dados = await api.listarUsuarios({
        perfil: filtros.perfil,
        busca: filtros.busca || undefined,
        pagina: filtros.pagina,
        tamanho: TAMANHO,
      });
      setCarga({ chave, dados });
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e : new ApiError("desconhecido", String(e)));
    }
  }, [chave]);

  useCarregar(carregar);

  function trocarNaLista(atualizado: Usuario) {
    setCarga(
      (atual) =>
        atual && {
          ...atual,
          dados: {
            ...atual.dados,
            itens: atual.dados.itens.map((u) => (u.id === atualizado.id ? atualizado : u)),
          },
        },
    );
  }

  async function alternarAtivo(usuario: Usuario) {
    // Atualização otimista: muda na tela e desfaz se a API recusar.
    trocarNaLista({ ...usuario, ativo: !usuario.ativo });
    try {
      const atualizado = await api.atualizarUsuario(usuario.id, { ativo: !usuario.ativo });
      trocarNaLista(atualizado);
      notificar({
        tipo: "sucesso",
        titulo: `${atualizado.nome} foi ${atualizado.ativo ? "reativado" : "desativado"}`,
        descricao: atualizado.ativo ? undefined : "O acesso foi cortado na hora, mesmo se estiver logado.",
      });
    } catch (e) {
      trocarNaLista(usuario);
      notificar({
        tipo: "erro",
        titulo: "Não foi possível alterar o usuário",
        descricao: e instanceof ApiError ? e.message : undefined,
      });
    }
  }

  return (
    <>
      <BarraPagina
        trilha={<span className="font-medium text-texto">Usuários</span>}
        acoes={
          <Botao onClick={() => setCriando(true)}>
            <UserPlus className="size-3.5" />
            Novo usuário
          </Botao>
        }
      />

      <div className="flex flex-col gap-2 border-b border-linha px-4 py-2.5 sm:flex-row sm:items-center sm:px-6">
        <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
          {ABAS.map((aba) => (
            <button
              key={aba.rotulo}
              onClick={() => {
                setPerfil(aba.valor);
                setPagina(1);
              }}
              className={clsx(
                "inline-flex h-7 shrink-0 items-center rounded-md px-2.5 text-xs font-medium transition",
                perfil === aba.valor ? "bg-hover text-texto" : "text-suave hover:text-texto-2",
              )}
            >
              {aba.rotulo}
            </button>
          ))}
        </div>
        <div className="hidden flex-1 sm:block" />
        <CampoBusca
          valor={busca}
          aoMudar={(v) => {
            setBusca(v);
            setPagina(1);
          }}
          placeholder="Nome ou email…"
        />
      </div>

      {erro && !resultado ? (
        <ErroApi mensagem={erro.message} aoTentar={carregar} />
      ) : !resultado ? (
        <div className="space-y-px p-4 sm:px-6">
          {[1, 2, 3].map((n) => (
            <Skeleton key={n} className="h-12 w-full" />
          ))}
        </div>
      ) : resultado.total === 0 ? (
        <EstadoVazio
          className="my-auto"
          icone={buscaAtrasada ? SearchX : Users}
          titulo={buscaAtrasada ? "Ninguém encontrado" : "Nenhum usuário aqui"}
          descricao={buscaAtrasada ? "Tente outro nome ou email." : "Crie um usuário pelo botão acima."}
        />
      ) : (
        <div className={clsx("transition-opacity", carregando && "opacity-60")}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-[13px]">
              <thead className="border-b border-linha text-left text-xs text-apagado">
                <tr>
                  <th className="py-2.5 pr-3 pl-4 font-medium sm:pl-6">Nome</th>
                  <th className="w-36 px-3 py-2.5 font-medium">Perfil</th>
                  <th className="w-36 px-3 py-2.5 font-medium">Criado em</th>
                  <th className="w-40 py-2.5 pr-4 pl-3 text-right font-medium sm:pr-6">Acesso</th>
                </tr>
              </thead>
              <tbody>
                {resultado.itens.map((u) => (
                  <tr key={u.id} className={clsx("border-b border-linha-suave", !u.ativo && "opacity-60")}>
                    <td className="max-w-0 py-2.5 pr-3 pl-4 sm:pl-6">
                      <div className="flex items-center gap-2.5">
                        <Avatar usuario={u} />
                        <div className="min-w-0 leading-tight">
                          <p className="truncate font-medium text-texto">
                            {u.nome}
                            {u.id === eu?.id && <span className="ml-1.5 text-xs font-normal text-apagado">(você)</span>}
                          </p>
                          <p className="truncate text-xs text-suave">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-texto-2">{PERFIS[u.perfil].rotulo}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-suave">{formatarData(u.criado_em)}</td>
                    <td className="py-2.5 pr-4 pl-3 text-right sm:pr-6">
                      {u.id === eu?.id ? (
                        <span className="text-xs text-apagado">Sua conta</span>
                      ) : (
                        <button
                          role="switch"
                          aria-checked={u.ativo}
                          onClick={() => void alternarAtivo(u)}
                          className="inline-flex items-center gap-2 text-xs text-suave hover:text-texto"
                        >
                          {u.ativo ? "Ativo" : "Desativado"}
                          <span
                            className={clsx(
                              "relative h-4 w-7 rounded-full transition-colors",
                              u.ativo ? "bg-sucesso" : "bg-trilho",
                            )}
                          >
                            <span
                              className={clsx(
                                "absolute top-0.5 size-3 rounded-full bg-white shadow transition-all",
                                u.ativo ? "left-3.5" : "left-0.5",
                              )}
                            />
                          </span>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Paginacao
            pagina={resultado.pagina}
            paginas={resultado.paginas}
            total={resultado.total}
            tamanho={resultado.tamanho}
            aoMudar={setPagina}
            rotulo="usuários"
          />
        </div>
      )}

      {criando && (
        <NovoUsuario
          aoFechar={() => setCriando(false)}
          aoCriar={(novo) => {
            setCriando(false);
            notificar({ tipo: "sucesso", titulo: `${PERFIS[novo.perfil].rotulo} ${novo.nome} criado` });
            void carregar();
          }}
        />
      )}
    </>
  );
}

function NovoUsuario({ aoFechar, aoCriar }: { aoFechar: () => void; aoCriar: (u: Usuario) => void }) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [perfil, setPerfil] = useState<Perfil>("tecnico");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      aoCriar(await api.criarUsuario({ nome: nome.trim(), email: email.trim(), senha, perfil }));
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Erro inesperado ao criar o usuário.");
      setEnviando(false);
    }
  }

  const campo =
    "h-9 w-full rounded-md border border-linha bg-fundo/50 px-3 text-[13px] text-texto placeholder:text-apagado focus:border-destaque/60 focus:outline-none";

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto px-4 py-[10vh]">
      <div className="fixed inset-0 bg-veu backdrop-blur-[2px]" onClick={aoFechar} />
      <form
        role="dialog"
        aria-label="Novo usuário"
        onSubmit={enviar}
        onKeyDown={(e) => e.key === "Escape" && aoFechar()}
        className="animate-surgir relative w-full max-w-md rounded-xl border border-linha bg-elevado p-5 shadow-2xl shadow-sombra"
      >
        <div className="mb-4 flex items-center">
          <h2 className="text-sm font-semibold text-texto">Novo usuário</h2>
          <button
            type="button"
            onClick={aoFechar}
            className="ml-auto rounded p-1 text-suave hover:bg-hover hover:text-texto"
            aria-label="Fechar"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs text-suave">Perfil</span>
            <div className="grid grid-cols-3 gap-1 rounded-lg border border-linha bg-fundo p-1">
              {(["tecnico", "admin", "cliente"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPerfil(p)}
                  className={clsx(
                    "h-7 rounded-md text-xs font-medium transition",
                    perfil === p ? "bg-elevado text-texto shadow-sm ring-1 ring-linha" : "text-suave hover:text-texto",
                  )}
                >
                  {PERFIS[p].rotulo}
                </button>
              ))}
            </div>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-suave">Nome</span>
            <input autoFocus required minLength={3} value={nome} onChange={(e) => setNome(e.target.value)} className={campo} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-suave">Email</span>
            <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={campo} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs text-suave">Senha inicial</span>
            <input
              required
              type="password"
              minLength={8}
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className={campo}
              placeholder="Pelo menos 8 caracteres"
            />
          </label>
        </div>

        {erro && (
          <p className="mt-3 rounded-lg border border-perigo/25 bg-perigo/[0.06] px-3 py-2 text-[13px] text-perigo">
            {erro}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <Botao type="button" variante="fantasma" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao type="submit" carregando={enviando}>
            Criar {PERFIS[perfil].rotulo.toLowerCase()}
          </Botao>
        </div>
      </form>
    </div>
  );
}
