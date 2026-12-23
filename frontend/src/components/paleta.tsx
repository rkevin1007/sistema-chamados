"use client";

import clsx from "clsx";
import {
  CalendarCheck,
  CircleCheckBig,
  Hash,
  Hourglass,
  Inbox,
  KeyRound,
  LayoutDashboard,
  MessageSquareText,
  MessagesSquare,
  Moon,
  Plus,
  Search,
  Sun,
  Table2,
  LogOut,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { ETAPAS } from "@/lib/etapas";
import { codigo, STATUS } from "@/lib/format";
import { useSessao } from "@/lib/sessao";
import { alternarTema, useTema } from "@/lib/tema";
import { IconeStatus } from "./icones";
import { Janela } from "./janela";
import { Tecla } from "./ui";

type Item = {
  id: string;
  grupo: string;
  rotulo: string;
  icone: React.ReactNode;
  detalhe?: string;
  executar: () => void | Promise<void>;
};

/** Busca rápida (Ctrl+K): encontra chamados pelo número ou texto e executa ações. */
export function Paleta({ aoFechar }: { aoFechar: () => void }) {
  const router = useRouter();
  const { usuario, sair } = useSessao();
  const perfil = usuario?.perfil;
  const { chamados } = useChamados();
  const tema = useTema();
  const [busca, setBusca] = useState("");
  const [indice, setIndice] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const listaRef = useRef<HTMLDivElement>(null);

  function ir(href: string) {
    aoFechar();
    router.push(href);
  }

  const termo = busca.trim().toLowerCase();
  const numero = /^(ch-?)?\s*(\d+)$/i.exec(termo)?.[2];

  const itens: Item[] = [];

  // Número digitado: busca direto na API (GET /chamados/{id}).
  // Para o cliente, chamado de outra pessoa responde 404, como se não existisse.
  if (numero) {
    itens.push({
      id: "numero",
      grupo: "Ir para",
      rotulo: `Abrir chamado ${codigo(Number(numero))}`,
      icone: <Hash className="size-4" />,
      executar: async () => {
        try {
          const chamado = await api.buscarChamado(Number(numero));
          ir(`/chamados/${chamado.id}`);
        } catch (e) {
          setAviso(
            e instanceof ApiError && e.tipo === "nao_encontrado"
              ? `Não existe chamado ${codigo(Number(numero))}.`
              : "Não foi possível falar com a API.",
          );
        }
      },
    });
  }

  // Ações conforme o perfil.
  const acoes: (Item & { perfis: string[] })[] = [
    { id: "novo", grupo: "Ações", rotulo: "Abrir novo chamado", icone: <Plus className="size-4" />, detalhe: "N", perfis: ["cliente"], executar: () => ir("/cliente/novo") },
    { id: "meus", grupo: "Ações", rotulo: "Ir para Meus chamados", icone: <Inbox className="size-4" />, perfis: ["cliente"], executar: () => ir("/cliente") },
    { id: "meus-resolvidos", grupo: "Ações", rotulo: "Ir para Resolvidos", icone: <CircleCheckBig className="size-4" />, perfis: ["cliente"], executar: () => ir("/cliente/resolvidos") },
    { id: "aguardando", grupo: "Ações", rotulo: "Ir para Aguardando", icone: <Hourglass className="size-4" />, perfis: ["tecnico", "admin"], executar: () => ir(ETAPAS.aguardando.href) },
    { id: "atendimentos", grupo: "Ações", rotulo: "Ir para Meus atendimentos", icone: <MessagesSquare className="size-4" />, perfis: ["tecnico", "admin"], executar: () => ir(ETAPAS.meus.href) },
    { id: "visitas", grupo: "Ações", rotulo: "Ir para Visitas", icone: <CalendarCheck className="size-4" />, perfis: ["tecnico", "admin"], executar: () => ir(ETAPAS.visitas.href) },
    { id: "equipe", grupo: "Ações", rotulo: "Ir para Com a equipe", icone: <Users className="size-4" />, perfis: ["tecnico", "admin"], executar: () => ir(ETAPAS.equipe.href) },
    { id: "resolvidos", grupo: "Ações", rotulo: "Ir para Resolvidos", icone: <CircleCheckBig className="size-4" />, perfis: ["tecnico"], executar: () => ir(ETAPAS.resolvidos.href) },
    { id: "visao", grupo: "Ações", rotulo: "Ir para Visão geral", icone: <LayoutDashboard className="size-4" />, perfis: ["admin"], executar: () => ir("/admin") },
    { id: "todos", grupo: "Ações", rotulo: "Ir para Todos os chamados", icone: <Table2 className="size-4" />, perfis: ["admin"], executar: () => ir("/admin/chamados") },
    { id: "usuarios", grupo: "Ações", rotulo: "Ir para Usuários", icone: <Users className="size-4" />, perfis: ["admin"], executar: () => ir("/admin/usuarios") },
    { id: "respostas", grupo: "Ações", rotulo: "Ir para Respostas prontas", icone: <MessageSquareText className="size-4" />, perfis: ["admin"], executar: () => ir("/admin/respostas") },
    { id: "tema", grupo: "Ações", rotulo: tema === "escuro" ? "Mudar para modo claro" : "Mudar para modo escuro", icone: tema === "escuro" ? <Sun className="size-4" /> : <Moon className="size-4" />, perfis: ["cliente", "tecnico", "admin"], executar: () => { alternarTema(); aoFechar(); } },
    { id: "conta", grupo: "Ações", rotulo: "Trocar minha senha", icone: <KeyRound className="size-4" />, perfis: ["cliente", "tecnico", "admin"], executar: () => ir("/conta") },
    { id: "sair", grupo: "Ações", rotulo: "Sair", icone: <LogOut className="size-4" />, perfis: ["cliente", "tecnico", "admin"], executar: () => { aoFechar(); void sair(); } },
  ];
  itens.push(
    ...acoes.filter(
      (a) => perfil && a.perfis.includes(perfil) && (!termo || a.rotulo.toLowerCase().includes(termo)),
    ),
  );

  // Chamados (a API já mandou só os que este usuário pode ver).
  const visiveis = (chamados ?? [])
    .filter(
      (c) =>
        !termo ||
        c.titulo.toLowerCase().includes(termo) ||
        c.descricao.toLowerCase().includes(termo) ||
        codigo(c.id).toLowerCase().includes(termo),
    )
    .sort((a, b) => b.id - a.id)
    .slice(0, 8);
  itens.push(
    ...visiveis.map((c) => ({
      id: `c${c.id}`,
      grupo: "Chamados",
      rotulo: c.titulo,
      icone: <IconeStatus status={c.status} decorativo />,
      detalhe: `${STATUS[c.status].rotulo} · ${codigo(c.id)}`,
      executar: () => ir(`/chamados/${c.id}`),
    })),
  );

  const selecionado = Math.min(indice, Math.max(itens.length - 1, 0));

  useEffect(() => {
    listaRef.current
      ?.querySelector(`[data-indice="${selecionado}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [selecionado]);

  function aoTeclar(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndice((selecionado + 1) % Math.max(itens.length, 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndice((selecionado - 1 + itens.length) % Math.max(itens.length, 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      void itens[selecionado]?.executar();
    }
  }

  return (
    <Janela rapida titulo="Busca rápida" aoFechar={aoFechar} className="max-w-xl overflow-hidden">
      <div className="flex items-center gap-3 border-b border-linha px-4">
        <Search className="size-5 text-suave" aria-hidden />
        <input
          data-foco
          value={busca}
          onChange={(e) => {
            setBusca(e.target.value);
            setIndice(0);
            setAviso(null);
          }}
          onKeyDown={aoTeclar}
          placeholder="Número, título ou ação"
          aria-label="Buscar por número, título ou ação"
          className="h-14 min-w-0 flex-1 bg-transparent text-[1rem] outline-none"
        />
        <Tecla>Esc</Tecla>
      </div>

      {aviso && (
        <p role="alert" className="bg-perigo-tinta px-4 py-2.5 font-medium text-perigo">
          {aviso}
        </p>
      )}

      <div ref={listaRef} className="max-h-[min(26rem,60dvh)] overflow-y-auto p-2">
        {itens.length === 0 && (
          <p className="px-3 py-10 text-center text-suave">Nada encontrado para “{busca}”.</p>
        )}
        {itens.map((item, i) => {
          const mostrarGrupo = i === 0 || itens[i - 1].grupo !== item.grupo;
          return (
            <div key={item.id}>
              {mostrarGrupo && <p className="px-3 pt-3 pb-1.5 text-nota font-semibold text-suave">{item.grupo}</p>}
              <button
                type="button"
                data-indice={i}
                onMouseMove={() => setIndice(i)}
                onClick={() => void item.executar()}
                className={clsx(
                  "flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left",
                  i === selecionado ? "bg-hover text-texto" : "text-texto-2",
                )}
              >
                <span className="flex w-5 shrink-0 justify-center text-suave">{item.icone}</span>
                {/* No celular, o detalhe desce para o título caber. */}
                <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-3">
                  <span className="line-clamp-2 min-w-0 flex-1 font-medium wrap-anywhere">{item.rotulo}</span>
                  {item.detalhe &&
                    (item.detalhe.length === 1 ? (
                      <Tecla>{item.detalhe}</Tecla>
                    ) : (
                      <span className="shrink-0 text-nota text-suave">{item.detalhe}</span>
                    ))}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </Janela>
  );
}
