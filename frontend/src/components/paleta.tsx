"use client";

import clsx from "clsx";
import {
  ArrowRight,
  Hash,
  Inbox,
  LayoutGrid,
  ListChecks,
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
import { codigo } from "@/lib/format";
import { useSessao } from "@/lib/sessao";
import { alternarTema, useTema } from "@/lib/tema";
import { IconePrioridade, IconeStatus } from "./icones";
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
export function Paleta({
  aoFechar,
  aoNovoChamado,
}: {
  aoFechar: () => void;
  aoNovoChamado: () => void;
}) {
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
    { id: "novo", grupo: "Ações", rotulo: "Abrir novo chamado", icone: <Plus className="size-4" />, detalhe: "N", perfis: ["cliente"], executar: () => { aoFechar(); aoNovoChamado(); } },
    { id: "meus", grupo: "Ações", rotulo: "Ir para Meus chamados", icone: <Inbox className="size-4" />, perfis: ["cliente"], executar: () => ir("/cliente") },
    { id: "fila", grupo: "Ações", rotulo: "Ir para Fila de atendimento", icone: <ListChecks className="size-4" />, perfis: ["tecnico", "admin"], executar: () => ir("/tecnico") },
    { id: "visao", grupo: "Ações", rotulo: "Ir para Visão geral", icone: <LayoutGrid className="size-4" />, perfis: ["admin"], executar: () => ir("/admin") },
    { id: "todos", grupo: "Ações", rotulo: "Ir para Todos os chamados", icone: <Table2 className="size-4" />, perfis: ["admin"], executar: () => ir("/admin/chamados") },
    { id: "usuarios", grupo: "Ações", rotulo: "Ir para Usuários", icone: <Users className="size-4" />, perfis: ["admin"], executar: () => ir("/admin/usuarios") },
    { id: "tema", grupo: "Ações", rotulo: tema === "escuro" ? "Mudar para modo claro" : "Mudar para modo escuro", icone: tema === "escuro" ? <Sun className="size-4" /> : <Moon className="size-4" />, perfis: ["cliente", "tecnico", "admin"], executar: () => { alternarTema(); aoFechar(); } },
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
      icone: (
        <span className="flex items-center gap-1.5">
          <IconePrioridade prioridade={c.prioridade} />
          <IconeStatus status={c.status} />
        </span>
      ),
      detalhe: codigo(c.id),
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
    } else if (e.key === "Escape") {
      aoFechar();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[14vh]">
      <div className="absolute inset-0 bg-veu backdrop-blur-[2px]" onClick={aoFechar} />
      <div
        role="dialog"
        aria-label="Busca rápida"
        className="animate-surgir relative w-full max-w-xl overflow-hidden rounded-xl border border-linha bg-elevado shadow-2xl shadow-sombra"
      >
        <div className="flex items-center gap-3 border-b border-linha px-4">
          <Search className="size-4 text-suave" />
          <input
            autoFocus
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setIndice(0);
              setAviso(null);
            }}
            onKeyDown={aoTeclar}
            placeholder="Busque um chamado pelo número ou título, ou digite um comando…"
            className="h-12 flex-1 bg-transparent text-sm text-texto placeholder:text-apagado focus:outline-none"
          />
          <Tecla>Esc</Tecla>
        </div>

        {aviso && (
          <p className="border-b border-linha bg-perigo/[0.06] px-4 py-2 text-[13px] text-perigo">
            {aviso}
          </p>
        )}

        <div ref={listaRef} className="max-h-80 overflow-y-auto p-1.5">
          {itens.length === 0 && (
            <p className="px-3 py-8 text-center text-[13px] text-suave">Nada encontrado para “{busca}”.</p>
          )}
          {itens.map((item, i) => {
            const mostrarGrupo = i === 0 || itens[i - 1].grupo !== item.grupo;
            return (
              <div key={item.id}>
                {mostrarGrupo && (
                  <p className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-apagado">{item.grupo}</p>
                )}
                <button
                  data-indice={i}
                  onMouseMove={() => setIndice(i)}
                  onClick={() => void item.executar()}
                  className={clsx(
                    "flex w-full items-center gap-3 rounded-md px-2.5 py-2 text-left text-[13px]",
                    i === selecionado ? "bg-hover text-texto" : "text-texto-2",
                  )}
                >
                  <span className="flex w-8 shrink-0 justify-center text-suave">{item.icone}</span>
                  <span className="min-w-0 flex-1 truncate">{item.rotulo}</span>
                  {item.detalhe &&
                    (item.detalhe.length === 1 ? (
                      <Tecla>{item.detalhe}</Tecla>
                    ) : (
                      <span className="font-mono text-xs text-apagado">{item.detalhe}</span>
                    ))}
                  {i === selecionado && <ArrowRight className="size-3.5 text-suave" />}
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-4 border-t border-linha px-4 py-2 text-[11px] text-apagado">
          <span className="flex items-center gap-1.5">
            <Tecla>↑</Tecla>
            <Tecla>↓</Tecla> navegar
          </span>
          <span className="flex items-center gap-1.5">
            <Tecla>↵</Tecla> abrir
          </span>
        </div>
      </div>
    </div>
  );
}
