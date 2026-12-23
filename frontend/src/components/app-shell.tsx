"use client";

import clsx from "clsx";
import {
  CalendarCheck,
  CircleCheckBig,
  CircleUserRound,
  Hourglass,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquareText,
  MessagesSquare,
  Plus,
  Search,
  Table2,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, Suspense, useCallback, useContext, useEffect, useState } from "react";
import type { Chamado, Usuario } from "@/lib/api";
import { ChamadosProvider, useChamados } from "@/lib/chamados";
import { ETAPAS, type Etapa, etapaDe, telaDoCliente, TELAS_CLIENTE } from "@/lib/etapas";
import { useAtalho, useStatusApi } from "@/lib/hooks";
import { PERFIS, primeiroNome } from "@/lib/perfil";
import { SessaoProvider, useSessao, useUsuario } from "@/lib/sessao";
import { BotaoTema, SeletorTema } from "./botao-tema";
import { Entrada } from "./entrada";
import { Janela } from "./janela";
import { Logo } from "./logo";
import { TrocarSenha } from "./nova-senha";
import { Paleta } from "./paleta";
import { Avatar } from "./pessoa";
import { Botao, classesBotao, Tecla } from "./ui";

// Ação global que qualquer tela pode chamar.
const AcoesContext = createContext({ abrirBusca: () => {} });
export const useAcoes = () => useContext(AcoesContext);

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <SessaoProvider>
      <Porteiro>
        <ChamadosProvider>
          <Estrutura>{children}</Estrutura>
        </ChamadosProvider>
      </Porteiro>
    </SessaoProvider>
  );
}

/** Quem entrou com uma senha provisória cria a própria antes de usar o sistema (a API também exige). */
function Porteiro({ children }: { children: React.ReactNode }) {
  const { usuario, recarregar, sair } = useSessao();
  if (!usuario?.trocar_senha) return children;
  return (
    <Entrada>
      <h1 className="text-titulo font-bold tracking-tight">Crie sua senha</h1>
      <p className="mt-1.5 mb-6 text-suave">
        Olá, {primeiroNome(usuario.nome)}! Você entrou com uma senha provisória. Crie uma só sua para continuar.
      </p>
      <TrocarSenha rotuloAtual="Senha provisória" botao="Salvar e continuar" aoTrocar={() => void recarregar()} />
      <button
        type="button"
        onClick={() => void sair()}
        className="mt-5 font-semibold text-ligacao underline underline-offset-4"
      >
        Sair
      </button>
    </Entrada>
  );
}

function Estrutura({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const perfil = useUsuario()?.perfil;
  const [buscaAberta, setBuscaAberta] = useState(false);
  const [contaAberta, setContaAberta] = useState(false);

  const abrirBusca = useCallback(() => setBuscaAberta(true), []);
  const novoChamado = useCallback(() => router.push("/cliente/novo"), [router]);

  // Ctrl+K (ou ⌘K no Mac) abre a busca em qualquer tela.
  useEffect(() => {
    function aoTeclar(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setBuscaAberta((v) => !v);
      }
    }
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);

  // N abre um novo chamado (só para o cliente).
  useAtalho("n", novoChamado, perfil === "cliente" && !buscaAberta && !contaAberta);

  return (
    <AcoesContext.Provider value={{ abrirBusca }}>
      <a
        href="#conteudo"
        className="sr-only z-50 rounded-lg bg-folha px-4 py-3 font-semibold focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Pular para o conteúdo
      </a>

      {/* Computador: menu lateral azul */}
      <aside className="sobre-azul fixed inset-y-0 left-0 z-30 w-64 bg-barra max-lg:hidden print:hidden">
        <MenuLateral />
      </aside>

      {/* Celular: marca em cima e navegação ao alcance do polegar, embaixo */}
      <header className="sobre-azul sticky top-0 z-30 flex h-14 items-center bg-barra pr-1.5 pl-4 baixa:static baixa:h-12 lg:hidden print:hidden">
        <Logo />
        <BotaoTema className="ml-auto" />
        <button
          type="button"
          onClick={abrirBusca}
          aria-label="Buscar chamado"
          className="flex size-11 items-center justify-center rounded-lg text-barra-suave hover:text-white"
        >
          <Search className="size-5" />
        </button>
      </header>

      <main id="conteudo" className="flex min-h-[calc(100dvh-3.5rem)] flex-col pb-20 baixa:pb-14 lg:min-h-dvh lg:pb-0 lg:pl-64 print:p-0">
        <AvisoApi />
        {children}
      </main>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-linha bg-folha pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
      >
        <Suspense fallback={<LinksCelular ativo={null} />}>
          <ComRota>{(ativo) => <LinksCelular ativo={ativo} />}</ComRota>
        </Suspense>
        <button type="button" onClick={() => setContaAberta(true)} className={classeCelular(false)}>
          {perfil !== "cliente" ? (
            <>
              <Menu className="size-5.5" aria-hidden />
              Mais
            </>
          ) : (
            <>
              <CircleUserRound className="size-5.5" aria-hidden />
              Conta
            </>
          )}
        </button>
      </nav>

      {buscaAberta && <Paleta aoFechar={() => setBuscaAberta(false)} />}
      {contaAberta && <JanelaConta aoFechar={() => setContaAberta(false)} />}
    </AcoesContext.Provider>
  );
}

// ---------------------------------------------------------------- Itens de navegação

type ItemMenu = {
  rotulo: string;
  curto: string;
  href: string;
  icone: LucideIcon;
  contador?: number;
  /** Explica o número para quem usa leitor de tela. */
  sentido?: string;
  /** Mensagens de conversa ainda não lidas. */
  novas?: number;
  /** No celular não cabe na barra de baixo: aparece no botão Mais. */
  noMais?: boolean;
};

function useItensMenu(usuario: Usuario | null | undefined): ItemMenu[] {
  const { chamados } = useChamados();
  const lista = chamados ?? [];
  const somarNovas = (chamados: Chamado[]) => chamados.reduce((soma, c) => soma + c.nao_lidas, 0);
  const daEtapa = (etapa: Etapa) => lista.filter((c) => etapaDe(c, usuario) === etapa);
  const na = (etapa: Etapa) => daEtapa(etapa).length;
  // Uma tela por etapa, na ordem em que o trabalho acontece.
  const aguardando: ItemMenu = { ...ETAPAS.aguardando, icone: Hourglass, contador: na("aguardando"), sentido: "esperando um técnico" };
  const meus: ItemMenu = { ...ETAPAS.meus, icone: MessagesSquare, contador: na("meus"), sentido: "com você", novas: somarNovas(daEtapa("meus")) };
  const visitas: ItemMenu = {
    ...ETAPAS.visitas,
    icone: CalendarCheck,
    contador: na("visitas"),
    sentido: "marcadas",
    novas: somarNovas(daEtapa("visitas")),
  };
  const equipe: ItemMenu = { ...ETAPAS.equipe, icone: Users, contador: na("equipe"), sentido: "com outros técnicos", noMais: true };

  if (usuario?.perfil === "cliente") {
    return [
      {
        ...TELAS_CLIENTE.abertos,
        icone: Inbox,
        contador: lista.filter((c) => c.status !== "resolvido").length,
        sentido: "em aberto",
        novas: somarNovas(lista),
      },
      { ...TELAS_CLIENTE.resolvidos, icone: CircleCheckBig },
    ];
  }
  if (usuario?.perfil === "tecnico") {
    return [aguardando, meus, visitas, equipe, { ...ETAPAS.resolvidos, icone: CircleCheckBig }];
  }
  if (usuario?.perfil === "admin") {
    return [
      { rotulo: "Visão geral", curto: "Visão geral", href: "/admin", icone: LayoutDashboard },
      aguardando,
      meus,
      { ...visitas, noMais: true },
      equipe,
      { rotulo: "Todos os chamados", curto: "Chamados", href: "/admin/chamados", icone: Table2 },
      { rotulo: "Usuários", curto: "Usuários", href: "/admin/usuarios", icone: UserCog, noMais: true },
      { rotulo: "Respostas prontas", curto: "Respostas", href: "/admin/respostas", icone: MessageSquareText, noMais: true },
    ];
  }
  return [];
}

/** usePathname precisa de Suspense em rotas dinâmicas (ex.: /chamados/12). */
function ComRota({ children }: { children: (ativo: string) => React.ReactNode }) {
  return children(usePathname());
}

/**
 * O item aceso no menu. Dentro de um chamado, é a etapa em que ele está,
 * para a pessoa não perder a noção de onde veio.
 */
function useItemAtivo(caminho: string | null) {
  const usuario = useUsuario();
  const { chamados } = useChamados();
  const id = caminho?.match(/^\/chamados\/(\d+)(?:\/|$)/)?.[1];
  if (!id) return caminho;
  const chamado = chamados?.find((c) => c.id === Number(id));
  if (usuario?.perfil === "cliente") return telaDoCliente(chamado).href;
  if (usuario?.perfil !== "tecnico") return null;
  return chamado ? ETAPAS[etapaDe(chamado, usuario)].href : null;
}

// ---------------------------------------------------------------- Menu lateral

function MenuLateral() {
  const { usuario, sair } = useSessao();
  const { abrirBusca } = useAcoes();

  return (
    <div className="flex h-full flex-col py-5 text-white curta:py-4">
      <div className="px-5">
        <Logo />
      </div>

      <div className="mt-7 space-y-2 px-3 curta:mt-4">
        {usuario?.perfil === "cliente" && (
          <Link
            href="/cliente/novo"
            className="flex h-11 items-center gap-3 rounded-lg bg-white px-3 font-bold text-[#3f3bc6] transition-transform duration-150 ease-saida active:scale-[0.97]"
          >
            <Plus className="size-5" strokeWidth={2.5} aria-hidden />
            <span className="flex-1">Abrir chamado</span>
            <Tecla className="border-[#3f3bc6]/35 text-[#3f3bc6]">N</Tecla>
          </Link>
        )}
        <button
          type="button"
          onClick={abrirBusca}
          className="flex h-11 w-full items-center gap-3 rounded-lg bg-barra-campo px-3 text-barra-suave transition-colors hover:text-white"
        >
          <Search className="size-4.5" aria-hidden />
          <span className="flex-1 text-left">Buscar</span>
          <Tecla className="border-white/25 text-barra-suave">Ctrl K</Tecla>
        </button>
      </div>

      <nav aria-label="Principal" className="mt-5 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto py-1 pl-3 [scrollbar-width:none] curta:mt-2">
        <Suspense fallback={<LinksMenu ativo={null} />}>
          <ComRota>{(ativo) => <LinksMenu ativo={ativo} />}</ComRota>
        </Suspense>
      </nav>

      <div className="space-y-4 px-3 pt-4 curta:space-y-2 curta:pt-2">
        <SeletorTema sobreAzul />
        {usuario && (
          <div className="flex items-center gap-1">
            <Link
              href="/conta"
              title="Seus dados e senha"
              className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-1.5 pl-2 leading-tight transition-colors hover:bg-barra-hover"
            >
              <Avatar nome={usuario.nome} className="bg-white/15 text-white" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{usuario.nome}</span>
                <span className="block text-nota text-barra-suave">{PERFIS[usuario.perfil].rotulo}</span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => void sair()}
              className="flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-nota font-semibold text-barra-suave transition-colors hover:bg-barra-hover hover:text-white"
            >
              <LogOut className="size-4" aria-hidden />
              Sair
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Balão com o número de mensagens não lidas. */
function AvisoNovas({ quantidade, className }: { quantidade: number; className: string }) {
  return (
    <span
      className={clsx(
        "flex h-5 items-center gap-1 rounded-full px-1.5 text-[0.75rem] leading-none font-bold tabular-nums",
        className,
      )}
    >
      <MessageCircle className="size-3 max-[30rem]:hidden" strokeWidth={3} aria-hidden />
      {quantidade}
      <span className="sr-only"> {quantidade === 1 ? "mensagem nova" : "mensagens novas"}</span>
    </span>
  );
}

/** O item da página atual tem a cor do fundo e encosta nela: menu e página viram uma peça só. */
function LinksMenu({ ativo }: { ativo: string | null }) {
  const itens = useItensMenu(useUsuario());
  const aceso = useItemAtivo(ativo);
  return itens.map(({ rotulo, href, icone: Icone, contador, sentido, novas }) => {
    const selecionado = aceso === href;
    return (
      <Link
        key={href}
        href={href}
        aria-current={selecionado ? (ativo === href ? "page" : "true") : undefined}
        className={clsx(
          "flex h-11 shrink-0 items-center gap-3 rounded-l-lg pr-4 pl-3 font-semibold transition-colors -outline-offset-2 pointer-fine:curta:h-9.5",
          selecionado ? "bg-fundo text-texto" : "text-barra-suave hover:bg-barra-hover hover:text-white",
        )}
      >
        <Icone className={clsx("size-5", selecionado && "text-ligacao")} aria-hidden />
        <span className="flex-1 truncate">{rotulo}</span>
        {!!novas && <AvisoNovas quantidade={novas} className={selecionado ? "bg-destaque text-white" : "bg-white text-[#3f3bc6]"} />}
        {/* Mensagem nova é mais importante que o total, e os dois juntos cortariam o nome. */}
        {!!contador && !novas && (
          <span className="tabular-nums">
            {contador}
            <span className="sr-only"> {sentido}</span>
          </span>
        )}
      </Link>
    );
  });
}

// ---------------------------------------------------------------- Navegação no celular

function classeCelular(selecionado: boolean) {
  return clsx(
    "relative flex h-16 flex-1 flex-col items-center justify-center gap-1 px-1 text-[0.75rem] font-semibold whitespace-nowrap",
    // Em celular estreito, cada item ocupa o que o nome precisa, para nenhum ser cortado.
    "max-[30rem]:min-w-13 max-[30rem]:flex-auto baixa:h-11 baixa:flex-auto baixa:flex-row baixa:gap-2",
    selecionado ? "text-ligacao" : "text-suave",
  );
}

function LinksCelular({ ativo }: { ativo: string | null }) {
  const usuario = useUsuario();
  const itens = useItensMenu(usuario).filter((i) => !i.noMais);
  const aceso = useItemAtivo(ativo);
  return (
    <>
      {itens.map(({ curto, href, icone: Icone, contador, sentido, novas }) => (
        <Link key={href} href={href} aria-current={ativo === href ? "page" : undefined} className={classeCelular(aceso === href)}>
          <span className="relative baixa:flex baixa:items-center baixa:gap-1">
            <Icone className="size-5.5" aria-hidden />
            {!!contador && !novas && (
              <span className="absolute -top-1.5 left-3.5 baixa:static min-w-5 rounded-full bg-destaque px-1 text-center text-[0.75rem] leading-5 font-bold text-white tabular-nums">
                {contador}
                <span className="sr-only"> {sentido}</span>
              </span>
            )}
            {!!novas && <AvisoNovas quantidade={novas} className="absolute -top-1.5 left-3 baixa:static bg-alerta text-folha" />}
          </span>
          {curto}
        </Link>
      ))}
      {usuario?.perfil === "cliente" && (
        <Link
          href="/cliente/novo"
          aria-current={ativo === "/cliente/novo" ? "page" : undefined}
          className={classeCelular(ativo === "/cliente/novo")}
        >
          <Plus className="size-5.5" strokeWidth={2.5} aria-hidden />
          Abrir chamado
        </Link>
      )}
    </>
  );
}

function JanelaConta({ aoFechar }: { aoFechar: () => void }) {
  const { usuario, sair } = useSessao();
  const extras = useItensMenu(usuario).filter((i) => i.noMais);
  if (!usuario) return null;
  return (
    <Janela titulo={extras.length ? "Mais" : "Sua conta"} aoFechar={aoFechar} className="max-w-sm">
      <div className="flex items-center gap-3">
        <Avatar nome={usuario.nome} tamanho="lg" />
        <div className="min-w-0">
          <p className="truncate font-semibold">{usuario.nome}</p>
          <p className="truncate text-nota text-suave">{usuario.email}</p>
          <p className="text-nota text-suave">{PERFIS[usuario.perfil].rotulo}</p>
        </div>
      </div>
      {extras.length > 0 && (
        <nav aria-label="Outras telas" className="mt-5 divide-y divide-linha border-y border-linha">
          {extras.map(({ rotulo, href, icone: Icone, contador }) => (
            <Link key={href} href={href} onClick={aoFechar} className="flex h-13 items-center gap-3 font-semibold">
              <Icone className="size-5 text-ligacao" aria-hidden />
              <span className="flex-1">{rotulo}</span>
              {!!contador && <span className="text-suave tabular-nums">{contador}</span>}
            </Link>
          ))}
        </nav>
      )}
      <div className="mt-6 space-y-3">
        <SeletorTema />
        <Link href="/conta" onClick={aoFechar} className={clsx(classesBotao("secundario", "lg"), "w-full")}>
          <CircleUserRound className="size-4.5" aria-hidden />
          Meus dados e senha
        </Link>
        <Botao
          variante="secundario"
          tamanho="lg"
          className="w-full"
          onClick={() => {
            aoFechar();
            void sair();
          }}
        >
          <LogOut className="size-4.5" aria-hidden />
          Sair
        </Botao>
      </div>
    </Janela>
  );
}

/** Faixa que só aparece quando o sistema perde a conexão com a API. */
function AvisoApi() {
  const estado = useStatusApi();
  if (estado.tipo !== "offline") return null;
  return (
    <p role="status" className="bg-perigo-tinta px-4 py-2.5 font-medium text-perigo sm:px-8 lg:px-10">
      Sem conexão com o servidor. O que você vê pode estar desatualizado; tentamos de novo a cada 30 segundos.
    </p>
  );
}
