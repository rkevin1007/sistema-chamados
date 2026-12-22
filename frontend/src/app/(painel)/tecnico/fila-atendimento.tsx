"use client";

import clsx from "clsx";
import { CircleCheckBig, Inbox, SearchX } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { FichaChamado } from "@/components/ficha-chamado";
import { CampoBusca, FiltroPrioridade } from "@/components/filtros";
import { EtiquetaPrioridade } from "@/components/icones";
import { Abas, Botao, CabecalhoPagina, ErroApi, EstadoVazio, Pagina, Skeleton, type Aba } from "@/components/ui";
import type { Chamado, Prioridade, Usuario } from "@/lib/api";
import { LIMITE_LISTA, useChamados } from "@/lib/chamados";
import { codigo, idade, ordenarPorUrgencia } from "@/lib/format";
import { useAgora, useTelaLarga } from "@/lib/hooks";
import { avisoDeMensagens } from "@/lib/regras";
import { useUsuario } from "@/lib/sessao";

type AbaFila = "aguardando" | "comigo" | "equipe" | "resolvidos";

const ORDEM_ABAS: AbaFila[] = ["aguardando", "comigo", "equipe", "resolvidos"];
const ROTULO_ABA: Record<AbaFila, string> = {
  aguardando: "Aguardando",
  comigo: "Comigo",
  equipe: "Com a equipe",
  resolvidos: "Resolvidos",
};
const ABA_VAZIA: Record<AbaFila, { titulo: string; descricao: string }> = {
  aguardando: { titulo: "Ninguém aguardando", descricao: "Os novos chamados dos clientes aparecem aqui sozinhos." },
  comigo: { titulo: "Nada com você agora", descricao: "Assuma um chamado da aba Aguardando para começar." },
  equipe: { titulo: "Ninguém mais em atendimento", descricao: "Aqui ficam os chamados assumidos pelos outros técnicos." },
  resolvidos: { titulo: "Nenhum chamado resolvido", descricao: "Os atendimentos concluídos ficam guardados aqui." },
};

function abaDe(chamado: Chamado, usuario: Usuario | null | undefined): AbaFila {
  if (chamado.status === "aberto") return "aguardando";
  if (chamado.status === "resolvido") return "resolvidos";
  return chamado.tecnico?.id === usuario?.id ? "comigo" : "equipe";
}

/**
 * Mesa de atendimento: a fila à esquerda e o chamado escolhido à direita.
 * A aba e o chamado ficam no endereço (?aba=comigo&chamado=12), então dá para
 * recarregar a página ou mandar o link para alguém. No celular, tocar em um
 * chamado abre a página dele.
 */
export function FilaAtendimento() {
  const { chamados, total, erro, carregando, recarregar, destaque } = useChamados();
  const usuario = useUsuario();
  const parametros = useSearchParams();
  const telaLarga = useTelaLarga();
  const [prioridade, setPrioridade] = useState<Prioridade | "todas">("todas");
  const [busca, setBusca] = useState("");

  const lista = chamados ?? [];
  const idNoEndereco = Number(parametros.get("chamado")) || null;
  const abaNoEndereco = ORDEM_ABAS.find((a) => a === parametros.get("aba"));
  const chamadoNoEndereco = lista.find((c) => c.id === idNoEndereco);
  const aba = abaNoEndereco ?? (chamadoNoEndereco ? abaDe(chamadoNoEndereco, usuario) : "aguardando");

  function irPara(novaAba: AbaFila, chamado?: number) {
    const novos = new URLSearchParams({ aba: novaAba });
    if (chamado) novos.set("chamado", String(chamado));
    window.history.replaceState(null, "", `?${novos}`);
  }

  const termo = busca.trim().toLowerCase();
  const filtrando = prioridade !== "todas" || termo !== "";
  const filtrados = lista
    .filter((c) => prioridade === "todas" || c.prioridade === prioridade)
    .filter(
      (c) =>
        !termo ||
        [c.titulo, c.descricao, c.cliente.nome, codigo(c.id)].some((t) => t.toLowerCase().includes(termo)),
    );
  const daAba = filtrados
    .filter((c) => abaDe(c, usuario) === aba)
    // Resolvidos: o mais recente primeiro. Nas outras abas, o mais urgente primeiro.
    .sort(aba === "resolvidos" ? (a, b) => Date.parse(b.atualizado_em) - Date.parse(a.atualizado_em) : ordenarPorUrgencia);

  const abas: Aba<AbaFila>[] = ORDEM_ABAS.map((a) => {
    const itens = filtrados.filter((c) => abaDe(c, usuario) === a);
    const urgentes = a === "aguardando" ? itens.filter((c) => c.prioridade === "alta").length : 0;
    const naoLidas = itens.reduce((soma, c) => soma + c.nao_lidas, 0);
    return {
      valor: a,
      rotulo: ROTULO_ABA[a],
      total: itens.length,
      alerta: urgentes ? `${urgentes} ${urgentes === 1 ? "urgente" : "urgentes"}` : undefined,
      novas: naoLidas ? `${naoLidas} ${naoLidas === 1 ? "nova" : "novas"}` : undefined,
    };
  });

  const selecionado = idNoEndereco ?? daAba[0]?.id ?? null;

  if (erro && !chamados) {
    return (
      <Pagina>
        <ErroApi mensagem={erro.message} aoTentar={recarregar} />
      </Pagina>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:h-dvh lg:flex-none">
      <div className="space-y-4 px-4 pt-6 pb-4 sm:px-8 lg:px-6 lg:pt-7">
        <CabecalhoPagina titulo="Fila de atendimento" />
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <Abas abas={abas} ativa={aba} aoMudar={(a) => irPara(a)} rotulo="Situação dos chamados" />
          <div className="grid gap-2 sm:grid-cols-2 xl:flex">
            <FiltroPrioridade valor={prioridade} aoMudar={setPrioridade} className="xl:w-52" />
            <CampoBusca valor={busca} aoMudar={setBusca} placeholder="Título, cliente ou número" className="xl:w-64" />
          </div>
        </div>
        {total > LIMITE_LISTA && (
          <p className="text-nota text-suave">
            Mostrando os {LIMITE_LISTA} chamados mais recentes de {total}.
          </p>
        )}
      </div>

      <div className="min-h-0 flex-1 lg:grid lg:grid-cols-[minmax(19rem,25rem)_1fr]">
        {/* Fila */}
        <section aria-label={ROTULO_ABA[aba]} className="min-h-0 px-4 pb-6 sm:px-8 lg:overflow-y-auto lg:pr-0 lg:pl-3">
          {carregando ? (
            <div className="space-y-2 lg:pr-3">
              {[1, 2, 3, 4].map((n) => (
                <Skeleton key={n} className="h-24 w-full" />
              ))}
            </div>
          ) : daAba.length === 0 ? (
            filtrando ? (
              <EstadoVazio
                icone={SearchX}
                titulo="Nenhum chamado com esse filtro"
                acao={
                  <Botao
                    variante="secundario"
                    onClick={() => {
                      setPrioridade("todas");
                      setBusca("");
                    }}
                  >
                    Limpar filtros
                  </Botao>
                }
              />
            ) : (
              <EstadoVazio icone={aba === "aguardando" ? CircleCheckBig : Inbox} {...ABA_VAZIA[aba]} />
            )
          ) : (
            <ul className="space-y-1 max-lg:space-y-2">
              {daAba.map((c) => (
                <ItemFila
                  key={c.id}
                  chamado={c}
                  selecionado={telaLarga && c.id === selecionado}
                  destacado={destaque === c.id}
                  aoEscolher={telaLarga ? () => irPara(aba, c.id) : undefined}
                />
              ))}
            </ul>
          )}
        </section>

        {/* Chamado escolhido (só em telas largas) */}
        {telaLarga && (
          <section aria-label="Chamado escolhido" className="min-h-0 overflow-y-auto bg-folha">
            {selecionado ? (
              <div className="max-w-3xl px-8 py-8 xl:px-10">
                <FichaChamado
                  key={selecionado}
                  id={selecionado}
                  // Mudou de situação: a tela acompanha o chamado até a nova aba.
                  aoMudar={(c) => irPara(abaDe(c, usuario), c.id)}
                />
              </div>
            ) : (
              !carregando && <p className="p-10 text-suave">Escolha um chamado na lista para ver os detalhes.</p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

/** O item escolhido tem a cor da ficha e encosta nela, para ficar claro o que está aberto. */
function ItemFila({
  chamado,
  selecionado,
  destacado,
  aoEscolher,
}: {
  chamado: Chamado;
  selecionado: boolean;
  destacado: boolean;
  /** Mostra ao lado, sem trocar de página. Sem isto, o link abre a página do chamado. */
  aoEscolher?: () => void;
}) {
  const agora = useAgora();
  const novas = avisoDeMensagens(chamado.nao_lidas);
  return (
    <li>
      <Link
        href={`/chamados/${chamado.id}${chamado.status === "em_andamento" ? "#conversa" : ""}`}
        aria-current={selecionado || undefined}
        onClick={(e) => {
          // Ctrl/⌘ + clique continua abrindo em outra aba do navegador.
          if (!aoEscolher || e.ctrlKey || e.metaKey || e.shiftKey) return;
          e.preventDefault();
          aoEscolher();
        }}
        className={clsx(
          "block rounded-xl px-4 py-3.5 transition-colors max-lg:bg-folha lg:rounded-r-none",
          selecionado ? "bg-folha" : "lg:hover:bg-hover",
          destacado && "animate-brilho",
        )}
      >
        <span className="flex items-start justify-between gap-4">
          <span className="line-clamp-2 font-semibold wrap-anywhere">{chamado.titulo}</span>
          <span className="shrink-0 text-nota leading-[1.375rem] text-suave tabular-nums">{idade(chamado.criado_em, agora)}</span>
        </span>
        <span className="mt-1.5 flex min-w-0 items-center gap-3 text-nota text-suave">
          <EtiquetaPrioridade prioridade={chamado.prioridade} />
          <span className="truncate">{chamado.cliente.nome}</span>
        </span>
        {novas && (
          <span className="mt-2 inline-flex h-6 items-center rounded-md bg-destaque px-2 text-nota font-semibold text-white">
            {novas}
          </span>
        )}
      </Link>
    </li>
  );
}
