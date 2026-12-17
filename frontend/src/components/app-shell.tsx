"use client";

import clsx from "clsx";
import {
  Check,
  ChevronsUpDown,
  Inbox,
  LayoutGrid,
  ListChecks,
  LogOut,
  Menu,
  Plus,
  Search,
  Table2,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, Suspense, useCallback, useContext, useEffect, useState } from "react";
import { ChamadosProvider, useChamados } from "@/lib/chamados";
import { useAtalho, useStatusApi } from "@/lib/hooks";
import { definirPerfil, ehMeuChamado, PERFIS, useMeusChamados, usePerfil, type Perfil } from "@/lib/perfil";
import { BotaoTema, SeletorTema } from "./botao-tema";
import { Logo } from "./logo";
import { NovoChamado } from "./novo-chamado";
import { Paleta } from "./paleta";
import { Tecla } from "./ui";

// Ações globais que qualquer tela pode chamar (abrir a busca ou um novo chamado).
const AcoesContext = createContext({ abrirBusca: () => {}, abrirNovoChamado: () => {} });
export const useAcoes = () => useContext(AcoesContext);

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <ChamadosProvider>
      <Estrutura>{children}</Estrutura>
    </ChamadosProvider>
  );
}

function Estrutura({ children }: { children: React.ReactNode }) {
  const perfil = usePerfil();
  const [menuAberto, setMenuAberto] = useState(false);
  const [buscaAberta, setBuscaAberta] = useState(false);
  const [novoAberto, setNovoAberto] = useState(false);

  const abrirBusca = useCallback(() => setBuscaAberta(true), []);
  const abrirNovoChamado = useCallback(() => setNovoAberto(true), []);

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
  useAtalho("n", abrirNovoChamado, perfil === "cliente" && !buscaAberta && !novoAberto);

  return (
    <AcoesContext.Provider value={{ abrirBusca, abrirNovoChamado }}>
      <div className="min-h-screen">
        {/* Menu lateral fixo (computador) */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 lg:block">
          <MenuLateral />
        </aside>

        {/* Menu em gaveta (celular) */}
        {menuAberto && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-veu" onClick={() => setMenuAberto(false)} />
            <div className="animate-entrar absolute inset-y-0 left-0 w-64 border-r border-linha bg-fundo">
              <MenuLateral aoNavegar={() => setMenuAberto(false)} />
              <button
                onClick={() => setMenuAberto(false)}
                className="absolute top-3.5 -right-10 rounded-md p-1.5 text-texto-2"
                aria-label="Fechar menu"
              >
                <X className="size-5" />
              </button>
            </div>
          </div>
        )}

        {/* Barra do celular */}
        <header className="sticky top-0 z-30 flex h-12 items-center gap-3 border-b border-linha bg-fundo/90 px-3 backdrop-blur lg:hidden">
          <button
            onClick={() => setMenuAberto(true)}
            className="rounded-md p-1.5 text-texto-2 hover:bg-hover"
            aria-label="Abrir menu"
          >
            <Menu className="size-5" />
          </button>
          <Logo />
          <BotaoTema className="ml-auto" />
          <button
            onClick={abrirBusca}
            className="rounded-md p-1.5 text-texto-2 hover:bg-hover"
            aria-label="Buscar"
          >
            <Search className="size-4.5" />
          </button>
        </header>

        {/* Conteúdo em um painel "flutuante" */}
        <div className="lg:py-2 lg:pr-2 lg:pl-60">
          <main className="flex min-h-[calc(100vh-3rem)] flex-col bg-painel lg:min-h-[calc(100vh-1rem)] lg:rounded-xl lg:border lg:border-linha">
            {children}
          </main>
        </div>

        {buscaAberta && (
          <Paleta aoFechar={() => setBuscaAberta(false)} aoNovoChamado={abrirNovoChamado} />
        )}
        {novoAberto && <NovoChamado aoFechar={() => setNovoAberto(false)} />}
      </div>
    </AcoesContext.Provider>
  );
}

// ---------------------------------------------------------------- Menu lateral

type ItemMenu = { rotulo: string; href: string; icone: LucideIcon; contador?: number };

function useItensMenu(perfil: Perfil | null | undefined): ItemMenu[] {
  const { chamados } = useChamados();
  const meus = useMeusChamados();
  const lista = chamados ?? [];
  const aguardando = lista.filter((c) => c.status === "aberto").length;

  if (perfil === "cliente") {
    const emAberto = lista.filter(
      (c) => meus && ehMeuChamado(meus, c) && c.status !== "resolvido",
    ).length;
    return [{ rotulo: "Meus chamados", href: "/cliente", icone: Inbox, contador: emAberto }];
  }
  if (perfil === "tecnico") {
    return [{ rotulo: "Fila de atendimento", href: "/tecnico", icone: ListChecks, contador: aguardando }];
  }
  if (perfil === "admin") {
    return [
      { rotulo: "Visão geral", href: "/admin", icone: LayoutGrid },
      { rotulo: "Fila de atendimento", href: "/tecnico", icone: ListChecks, contador: aguardando },
      { rotulo: "Todos os chamados", href: "/admin/chamados", icone: Table2, contador: lista.length },
    ];
  }
  return [];
}

function MenuLateral({ aoNavegar }: { aoNavegar?: () => void }) {
  const perfil = usePerfil();
  const itens = useItensMenu(perfil);
  const { abrirBusca, abrirNovoChamado } = useAcoes();

  return (
    <div className="flex h-full flex-col px-3 py-3">
      <SeletorPerfil aoNavegar={aoNavegar} />

      <div className="mt-3 space-y-1">
        {perfil === "cliente" && (
          <button
            onClick={() => {
              aoNavegar?.();
              abrirNovoChamado();
            }}
            className="flex h-8 w-full items-center gap-2 rounded-md bg-destaque px-2.5 text-[13px] font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] transition hover:bg-destaque-forte"
          >
            <Plus className="size-4" />
            <span className="flex-1 text-left">Novo chamado</span>
            <Tecla className="border-white/20 bg-white/10 text-white/80">N</Tecla>
          </button>
        )}
        <button
          onClick={() => {
            aoNavegar?.();
            abrirBusca();
          }}
          className="flex h-8 w-full items-center gap-2 rounded-md border border-linha bg-elevado/50 px-2.5 text-[13px] text-suave transition hover:bg-hover hover:text-texto-2"
        >
          <Search className="size-3.5" />
          <span className="flex-1 text-left">Buscar…</span>
          <span className="flex gap-0.5">
            <Tecla>Ctrl</Tecla>
            <Tecla>K</Tecla>
          </span>
        </button>
      </div>

      <nav className="mt-5 flex flex-col gap-0.5">
        {/* usePathname precisa de Suspense em rotas dinâmicas (ex.: /chamados/12) */}
        <Suspense fallback={<LinksMenu itens={itens} ativo={null} aoNavegar={aoNavegar} />}>
          <LinksMenuComRota itens={itens} aoNavegar={aoNavegar} />
        </Suspense>
      </nav>

      <div className="mt-auto flex flex-col gap-3">
        <SeletorTema />
        <IndicadorApi />
      </div>
    </div>
  );
}

function LinksMenuComRota(props: { itens: ItemMenu[]; aoNavegar?: () => void }) {
  return <LinksMenu {...props} ativo={usePathname()} />;
}

function LinksMenu({
  itens,
  ativo,
  aoNavegar,
}: {
  itens: ItemMenu[];
  ativo: string | null;
  aoNavegar?: () => void;
}) {
  return itens.map(({ rotulo, href, icone: Icone, contador }) => {
    const selecionado = ativo === href;
    return (
      <Link
        key={href}
        href={href}
        onClick={aoNavegar}
        className={clsx(
          "flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] font-medium transition-colors",
          selecionado ? "bg-hover text-texto" : "text-suave hover:bg-hover/60 hover:text-texto-2",
        )}
      >
        <Icone className={clsx("size-4", selecionado ? "text-texto-2" : "text-apagado")} />
        <span className="flex-1">{rotulo}</span>
        {!!contador && <span className="text-xs text-apagado tabular-nums">{contador}</span>}
      </Link>
    );
  });
}

function Avatar({ perfil, tamanho = "md" }: { perfil: Perfil; tamanho?: "sm" | "md" }) {
  return (
    <span
      className={clsx(
        "flex shrink-0 items-center justify-center rounded-md bg-gradient-to-br font-semibold text-white",
        PERFIS[perfil].cor,
        tamanho === "sm" ? "size-5 text-[9px]" : "size-6 text-[10px]",
      )}
    >
      {PERFIS[perfil].iniciais}
    </span>
  );
}

/** Mostra quem está usando e permite trocar de perfil direto daqui. */
function SeletorPerfil({ aoNavegar }: { aoNavegar?: () => void }) {
  const perfil = usePerfil();
  const router = useRouter();
  const [aberto, setAberto] = useState(false);

  if (!perfil) return <div className="h-10" />;

  function trocar(novo: Perfil | null) {
    setAberto(false);
    aoNavegar?.();
    definirPerfil(novo);
    router.push(novo ? PERFIS[novo].inicio : "/");
  }

  return (
    <div className="relative">
      <button
        onClick={() => setAberto((v) => !v)}
        aria-expanded={aberto}
        className="flex h-10 w-full items-center gap-2.5 rounded-md px-2 text-left hover:bg-hover"
      >
        <Avatar perfil={perfil} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-[13px] font-medium text-texto">{PERFIS[perfil].nome}</span>
          <span className="block text-[11px] text-suave">{PERFIS[perfil].rotulo}</span>
        </span>
        <ChevronsUpDown className="size-3.5 text-apagado" />
      </button>

      {aberto && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setAberto(false)} />
          <div className="animate-surgir absolute top-full left-0 z-50 mt-1 w-64 origin-top-left rounded-lg border border-linha bg-elevado p-1 shadow-2xl shadow-sombra">
            <p className="px-2 pt-1 pb-1.5 text-[11px] font-medium text-apagado">Entrar como</p>
            {(Object.keys(PERFIS) as Perfil[]).map((p) => (
              <button
                key={p}
                onClick={() => trocar(p)}
                className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-hover"
              >
                <Avatar perfil={p} tamanho="sm" />
                <span className="flex-1 text-[13px] text-texto-2">
                  {PERFIS[p].rotulo}
                  <span className="text-apagado"> · {PERFIS[p].nome}</span>
                </span>
                {p === perfil && <Check className="size-3.5 text-suave" />}
              </button>
            ))}
            <div className="my-1 h-px bg-linha" />
            <button
              onClick={() => trocar(null)}
              className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] text-suave hover:bg-hover hover:text-texto"
            >
              <LogOut className="size-3.5" />
              Sair
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function IndicadorApi() {
  const estado = useStatusApi();
  return (
    <div
      className="flex items-center gap-2 rounded-md px-2.5 py-2 text-[11px] text-apagado"
      title="Conexão com a API FastAPI"
    >
      <span
        className={clsx(
          "size-1.5 rounded-full",
          estado.tipo === "online" && "bg-sucesso shadow-[0_0_8px] shadow-sucesso/60",
          estado.tipo === "offline" && "bg-perigo",
          estado.tipo === "verificando" && "bg-apagado",
        )}
      />
      {estado.tipo === "online" && `API conectada · v${estado.dados.versao}`}
      {estado.tipo === "offline" && <span className="text-perigo">API desconectada</span>}
      {estado.tipo === "verificando" && "Conectando…"}
    </div>
  );
}
