"use client";

import clsx from "clsx";
import { SearchX, UserPlus, Users } from "lucide-react";
import { useCallback, useState } from "react";
import { CampoSenha } from "@/components/campo-senha";
import { CampoBusca } from "@/components/filtros";
import { Janela } from "@/components/janela";
import { Paginacao } from "@/components/paginacao";
import { Avatar } from "@/components/pessoa";
import { useToast } from "@/components/toast";
import {
  Abas,
  Botao,
  CabecalhoPagina,
  classeCampo,
  ErroApi,
  ErroFormulario,
  EstadoVazio,
  Folha,
  Pagina,
  Skeleton,
} from "@/components/ui";
import { api, ApiError, type Pagina as PaginaApi, type Perfil, type Usuario } from "@/lib/api";
import { formatarData } from "@/lib/format";
import { useAtrasado, useCarregar } from "@/lib/hooks";
import { PERFIS } from "@/lib/perfil";
import { useUsuario } from "@/lib/sessao";

const TAMANHO = 20;
const ABAS: { valor: Perfil | "todos"; rotulo: string }[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "cliente", rotulo: "Clientes" },
  { valor: "tecnico", rotulo: "Técnicos" },
  { valor: "admin", rotulo: "Administradores" },
];

/** Gestão de usuários do admin: lista, cria técnicos e ativa/desativa contas. */
export function GestaoUsuarios() {
  const eu = useUsuario();
  const notificar = useToast();
  const [perfil, setPerfil] = useState<Perfil | "todos">("todos");
  const [busca, setBusca] = useState("");
  const [pagina, setPagina] = useState(1);
  const [criando, setCriando] = useState(false);
  const buscaAtrasada = useAtrasado(busca.trim());

  const chave = JSON.stringify({ perfil, busca: buscaAtrasada, pagina });
  const [carga, setCarga] = useState<{ chave: string; dados: PaginaApi<Usuario> } | null>(null);
  const [erro, setErro] = useState<ApiError | null>(null);
  const resultado = carga?.dados ?? null;
  const carregando = carga?.chave !== chave;

  const carregar = useCallback(async () => {
    const filtros = JSON.parse(chave);
    try {
      const dados = await api.listarUsuarios({
        perfil: filtros.perfil === "todos" ? undefined : filtros.perfil,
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

  async function definirAtivo(usuario: Usuario, ativo: boolean) {
    // Atualização otimista: muda na tela e desfaz se a API recusar.
    trocarNaLista({ ...usuario, ativo });
    try {
      const atualizado = await api.atualizarUsuario(usuario.id, { ativo });
      trocarNaLista(atualizado);
      notificar({
        tipo: "sucesso",
        titulo: ativo ? `${atualizado.nome} pode entrar de novo` : `${atualizado.nome} perdeu o acesso`,
        descricao: ativo ? undefined : "Vale na hora, mesmo para quem está com o sistema aberto.",
        // Clicou sem querer? Dá para voltar atrás pelo próprio aviso.
        acao: { rotulo: "Desfazer", aoClicar: () => void definirAtivo(atualizado, !ativo) },
      });
    } catch (e) {
      trocarNaLista(usuario);
      notificar({
        tipo: "erro",
        titulo: "Não foi possível alterar o acesso",
        descricao: e instanceof ApiError ? e.message : undefined,
      });
    }
  }

  return (
    <Pagina>
      <CabecalhoPagina
        titulo="Usuários"
        descricao="Clientes criam a própria conta. Técnicos e administradores são criados aqui."
        acoes={
          <Botao onClick={() => setCriando(true)}>
            <UserPlus className="size-4.5" aria-hidden />
            Novo usuário
          </Botao>
        }
      />

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Abas
          abas={ABAS}
          ativa={perfil}
          aoMudar={(p) => {
            setPerfil(p);
            setPagina(1);
          }}
          rotulo="Perfil"
        />
        <CampoBusca
          valor={busca}
          aoMudar={(v) => {
            setBusca(v);
            setPagina(1);
          }}
          placeholder="Nome ou email"
          className="lg:w-72"
        />
      </div>

      <div className="mt-4">
        {erro && !resultado ? (
          <ErroApi mensagem={erro.message} aoTentar={carregar} />
        ) : !resultado ? (
          <Skeleton className="h-80 w-full rounded-2xl" />
        ) : resultado.total === 0 ? (
          <Folha>
            <EstadoVazio
              icone={buscaAtrasada ? SearchX : Users}
              titulo={buscaAtrasada ? "Ninguém encontrado" : "Nenhum usuário com este perfil"}
              descricao={buscaAtrasada ? "Confira a escrita ou busque só uma parte do nome." : undefined}
            />
          </Folha>
        ) : (
          <Folha className={clsx("overflow-hidden transition-opacity", carregando && "opacity-60")}>
            <ul className="divide-y divide-linha">
              {resultado.itens.map((u) => (
                <li key={u.id} className="flex items-center gap-3.5 px-4 py-3 sm:px-5">
                  <Avatar nome={u.nome} tamanho="lg" className={u.ativo ? undefined : "bg-hover text-suave"} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {u.nome}
                      {u.id === eu?.id && <span className="font-medium text-suave"> (você)</span>}
                    </p>
                    <p className="truncate text-nota text-suave">
                      <span className="sm:hidden">{PERFIS[u.perfil].rotulo}, </span>
                      {u.email}
                    </p>
                  </div>
                  <p className="w-32 max-sm:hidden">{PERFIS[u.perfil].rotulo}</p>
                  <p className="w-44 text-suave max-lg:hidden">Desde {formatarData(u.criado_em)}</p>
                  <div className="flex w-36 justify-end max-sm:w-auto">
                    {u.id !== eu?.id && (
                      <Interruptor ligado={u.ativo} nome={u.nome} aoMudar={() => void definirAtivo(u, !u.ativo)} />
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <div className="border-t border-linha">
              <Paginacao
                pagina={resultado.pagina}
                paginas={resultado.paginas}
                total={resultado.total}
                tamanho={resultado.tamanho}
                aoMudar={setPagina}
                rotulo={["usuário", "usuários"]}
              />
            </div>
          </Folha>
        )}
      </div>

      {criando && (
        <NovoUsuario
          aoFechar={() => setCriando(false)}
          aoCriar={(novo) => {
            setCriando(false);
            notificar({ tipo: "sucesso", titulo: `${novo.nome} já pode entrar`, descricao: `Perfil: ${PERFIS[novo.perfil].rotulo}` });
            void carregar();
          }}
        />
      )}
    </Pagina>
  );
}

/** Liga e desliga o acesso da pessoa ao sistema. */
function Interruptor({ ligado, nome, aoMudar }: { ligado: boolean; nome: string; aoMudar: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ligado}
      aria-label={`Acesso de ${nome}`}
      onClick={aoMudar}
      className="flex h-11 items-center gap-2.5 rounded-lg px-2 text-nota font-semibold whitespace-nowrap"
    >
      <span className={clsx("max-sm:sr-only", !ligado && "text-suave")}>{ligado ? "Com acesso" : "Sem acesso"}</span>
      <span
        className={clsx(
          "h-6 w-10 shrink-0 rounded-full p-0.5 transition-colors duration-200",
          ligado ? "bg-destaque" : "bg-borda-campo",
        )}
      >
        <span
          className={clsx(
            "block size-5 rounded-full bg-white transition-transform duration-200 ease-saida",
            ligado && "translate-x-4",
          )}
        />
      </span>
    </button>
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
      setErro(err instanceof ApiError ? err.message : "Não foi possível criar o usuário. Tente de novo.");
      setEnviando(false);
    }
  }

  return (
    <Janela titulo="Novo usuário" aoFechar={aoFechar} className="max-w-md">
      <form onSubmit={enviar} className="space-y-5">
        <fieldset>
          <legend className="mb-1.5 font-semibold">O que essa pessoa vai fazer?</legend>
          <div className="space-y-2">
            {(["tecnico", "admin", "cliente"] as const).map((p) => (
              <label
                key={p}
                className={clsx(
                  "block rounded-lg border px-4 py-2.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ligacao",
                  perfil === p ? "border-ligacao bg-tinta inset-ring inset-ring-ligacao" : "border-borda-campo/60 hover:bg-hover",
                )}
              >
                <input type="radio" name="perfil" checked={perfil === p} onChange={() => setPerfil(p)} className="sr-only" />
                <span className="block font-semibold">{PERFIS[p].rotulo}</span>
                <span className="block text-nota text-texto-2">{PERFIS[p].descricao}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <label className="block">
          <span className="mb-1.5 block font-semibold">Nome completo</span>
          <input data-foco required minLength={3} value={nome} onChange={(e) => setNome(e.target.value)} className={classeCampo} />
        </label>
        <label className="block">
          <span className="mb-1.5 block font-semibold">Email</span>
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={classeCampo} />
        </label>
        <CampoSenha
          rotulo="Senha inicial"
          required
          minLength={8}
          autoComplete="new-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          placeholder="Pelo menos 8 caracteres"
        />
        {erro && <ErroFormulario>{erro}</ErroFormulario>}
        <div className="flex justify-end gap-2 pt-1">
          <Botao variante="fantasma" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao type="submit" carregando={enviando}>
            Criar {PERFIS[perfil].rotulo.toLowerCase()}
          </Botao>
        </div>
      </form>
    </Janela>
  );
}
