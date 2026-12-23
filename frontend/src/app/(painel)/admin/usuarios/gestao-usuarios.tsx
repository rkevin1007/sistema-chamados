"use client";

import clsx from "clsx";
import { Check, Copy, House, KeyRound, Pencil, SearchX, ShieldCheck, UserPlus, Users, Wrench, type LucideIcon } from "lucide-react";
import { useCallback, useState } from "react";
import { CampoEndereco, CampoTelefone } from "@/components/campos-contato";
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
  Interruptor,
  Pagina,
  Skeleton,
} from "@/components/ui";
import { api, ApiError, type Pagina as PaginaApi, type Perfil, type Usuario } from "@/lib/api";
import { formatarDiaCurto, formatarTelefone } from "@/lib/format";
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
  const [editando, setEditando] = useState<Usuario | null>(null);
  const [semSenha, setSemSenha] = useState<Usuario | null>(null);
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
    <Pagina className="max-w-[92rem]!">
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
          <div className={clsx("transition-opacity", carregando && "opacity-60")}>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,21rem),1fr))] gap-4">
              {resultado.itens.map((u) => (
                <CartaoUsuario
                  key={u.id}
                  usuario={u}
                  souEu={u.id === eu?.id}
                  aoMudar={() => void definirAtivo(u, !u.ativo)}
                  aoPedirSenha={() => setSemSenha(u)}
                  aoEditar={() => setEditando(u)}
                />
              ))}
            </ul>
            <div className="-mx-5 mt-2">
              <Paginacao
                pagina={resultado.pagina}
                paginas={resultado.paginas}
                total={resultado.total}
                tamanho={resultado.tamanho}
                aoMudar={setPagina}
                rotulo={["usuário", "usuários"]}
              />
            </div>
          </div>
        )}
      </div>

      {editando && (
        <EditarUsuario
          usuario={editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={(salvo) => {
            setEditando(null);
            trocarNaLista(salvo);
            notificar({ tipo: "sucesso", titulo: `Cadastro de ${salvo.nome} atualizado` });
          }}
        />
      )}
      {semSenha && <SenhaProvisoria usuario={semSenha} aoFechar={() => setSemSenha(null)} />}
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

const classeIcone =
  "flex size-10 items-center justify-center rounded-lg text-suave transition-colors hover:bg-hover hover:text-texto";
const ICONE_PERFIL: Record<Perfil, LucideIcon> = { cliente: House, tecnico: Wrench, admin: ShieldCheck };

/** Uma pessoa: quem é, o que faz no sistema e se pode entrar. */
function CartaoUsuario({
  usuario,
  souEu,
  aoMudar,
  aoPedirSenha,
  aoEditar,
}: {
  usuario: Usuario;
  souEu: boolean;
  aoMudar: () => void;
  aoPedirSenha: () => void;
  aoEditar: () => void;
}) {
  const Icone = ICONE_PERFIL[usuario.perfil];
  return (
    <li className="flex flex-col rounded-2xl bg-folha p-5 pb-3">
      <div className="flex items-center gap-3.5">
        <Avatar nome={usuario.nome} tamanho="lg" className={usuario.ativo ? undefined : "bg-hover text-suave"} />
        <div className="min-w-0 flex-1">
          <p className={clsx("truncate font-bold", !usuario.ativo && "text-suave")} title={usuario.nome}>
            {usuario.nome}
          </p>
          <p className="truncate text-nota text-suave" title={usuario.email}>
            {usuario.email}
          </p>
        </div>
        <div className="-mr-1.5 flex shrink-0 self-start">
          <button
            type="button"
            onClick={aoEditar}
            aria-label={`Editar cadastro de ${usuario.nome}`}
            title="Editar cadastro"
            className={classeIcone}
          >
            <Pencil className="size-4.5" />
          </button>
          {!souEu && (
            <button
              type="button"
              onClick={aoPedirSenha}
              aria-label={`Gerar senha provisória para ${usuario.nome}`}
              title="Gerar senha provisória"
              className={classeIcone}
            >
              <KeyRound className="size-4.5" />
            </button>
          )}
        </div>
      </div>
      <p className="mt-4 flex items-center gap-2 text-nota text-suave">
        <Icone className="size-4 text-ligacao" aria-hidden />
        <span className="font-semibold text-texto-2">{PERFIS[usuario.perfil].rotulo}</span>
        desde {formatarDiaCurto(usuario.criado_em)}
      </p>
      <p className="mt-1.5 mb-1 truncate text-nota text-suave">
        {[usuario.telefone && formatarTelefone(usuario.telefone), usuario.plano].filter(Boolean).join(", ") || "Sem telefone no cadastro"}
      </p>
      <div className="mt-3 flex min-h-11 items-center border-t border-linha pt-2">
        {souEu ? (
          <p className="flex h-11 items-center text-nota text-suave">Esta é a sua conta.</p>
        ) : (
          <Interruptor ligado={usuario.ativo} rotulo={`Acesso de ${usuario.nome}`} aoMudar={aoMudar}>
            {usuario.ativo ? "Pode entrar no sistema" : "Sem acesso ao sistema"}
          </Interruptor>
        )}
      </div>
    </li>
  );
}

function EditarUsuario({
  usuario,
  aoFechar,
  aoSalvar,
}: {
  usuario: Usuario;
  aoFechar: () => void;
  aoSalvar: (u: Usuario) => void;
}) {
  const [nome, setNome] = useState(usuario.nome);
  const [telefone, setTelefone] = useState(usuario.telefone ?? "");
  const [endereco, setEndereco] = useState(usuario.endereco ?? "");
  const [plano, setPlano] = useState(usuario.plano ?? "");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const ehCliente = usuario.perfil === "cliente";

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      const contato = { nome: nome.trim(), telefone };
      aoSalvar(
        await api.atualizarUsuario(
          usuario.id,
          ehCliente ? { ...contato, endereco: endereco.trim(), plano: plano.trim() } : contato,
        ),
      );
    } catch (err) {
      setErro(err instanceof ApiError ? err.message : "Não foi possível salvar. Tente de novo.");
      setEnviando(false);
    }
  }

  return (
    <Janela titulo="Editar cadastro" aoFechar={aoFechar} className="max-w-md">
      <form onSubmit={enviar} className="space-y-5">
        <label className="block">
          <span className="mb-1.5 block font-semibold">Nome completo</span>
          <input data-foco required minLength={3} maxLength={100} value={nome} onChange={(e) => setNome(e.target.value)} className={classeCampo} />
        </label>
        <CampoTelefone valor={telefone} aoMudar={setTelefone} opcional />
        {ehCliente && (
          <>
            <CampoEndereco valor={endereco} aoMudar={setEndereco} opcional />
            <label className="block">
              <span className="mb-1.5 block font-semibold">
                Plano contratado <span className="font-normal text-suave">(opcional)</span>
              </span>
              <input
                minLength={2}
                maxLength={60}
                value={plano}
                onChange={(e) => setPlano(e.target.value)}
                placeholder="Ex.: Fibra 500 mega"
                className={classeCampo}
              />
            </label>
          </>
        )}
        {erro && <ErroFormulario>{erro}</ErroFormulario>}
        <div className="flex justify-end gap-2 pt-1">
          <Botao variante="fantasma" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao type="submit" carregando={enviando}>
            Salvar
          </Botao>
        </div>
      </form>
    </Janela>
  );
}

/** Para quem esqueceu a senha: o admin passa uma provisória. */
function SenhaProvisoria({ usuario, aoFechar }: { usuario: Usuario; aoFechar: () => void }) {
  const [senha, setSenha] = useState<string | null>(null);
  const [copiada, setCopiada] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function gerar() {
    setEnviando(true);
    setErro(null);
    try {
      setSenha((await api.gerarSenha(usuario.id)).senha);
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Não foi possível gerar a senha. Tente de novo.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Janela titulo={senha ? "Senha provisória criada" : "Gerar senha provisória?"} aoFechar={aoFechar} className="max-w-md">
      {senha ? (
        <div className="space-y-5">
          <div className="flex items-center gap-3 rounded-lg bg-tinta py-2 pr-2 pl-4">
            <output aria-label="Senha provisória" className="flex-1 font-mono text-sub font-bold tracking-wide">
              {senha}
            </output>
            <Botao
              variante="secundario"
              onClick={async () => {
                await navigator.clipboard.writeText(senha).then(
                  () => setCopiada(true),
                  () => setCopiada(false),
                );
              }}
            >
              {copiada ? <Check className="size-4.5" aria-hidden /> : <Copy className="size-4.5" aria-hidden />}
              {copiada ? "Copiada" : "Copiar"}
            </Botao>
          </div>
          <p className="text-texto-2">
            Passe esta senha para {usuario.nome}. Ela não aparece de novo, e o sistema pede uma senha nova no primeiro acesso.
          </p>
          <div className="flex justify-end">
            <Botao onClick={aoFechar}>Pronto</Botao>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <p className="text-texto-2">
            A senha atual de <span className="font-semibold text-texto">{usuario.nome}</span> deixa de funcionar e a pessoa sai
            de todos os aparelhos.
          </p>
          {erro && <ErroFormulario>{erro}</ErroFormulario>}
          <div className="flex justify-end gap-2">
            <Botao variante="fantasma" onClick={aoFechar}>
              Cancelar
            </Botao>
            <Botao data-foco carregando={enviando} onClick={() => void gerar()}>
              Gerar senha
            </Botao>
          </div>
        </div>
      )}
    </Janela>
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
