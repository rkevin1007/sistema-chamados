"use client";

import { FileSearch, Hand, Info } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";
import { ExigePerfil } from "@/components/exige-perfil";
import { IconePrioridade, IconeStatus } from "@/components/icones";
import { BotaoProximoPasso, MenuStatus } from "@/components/menu-status";
import { Avatar, Pessoa } from "@/components/pessoa";
import { BarraPagina, Botao, classesBotao, EstadoVazio, ErroApi, Etapas, Skeleton } from "@/components/ui";
import { api, ApiError, type Chamado, type ChamadoDetalhe, type StatusChamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { codigo, formatarData, PRIORIDADE, STATUS, tempoDecorrido } from "@/lib/format";
import { useAgora, useAtualizacaoAutomatica } from "@/lib/hooks";
import { podeRedistribuir } from "@/lib/regras";
import { useUsuario } from "@/lib/sessao";

const MENSAGEM_CLIENTE: Record<StatusChamado, string> = {
  aberto: "Seu chamado está na fila. Um técnico vai assumir o atendimento em breve.",
  em_andamento: "Um técnico já está cuidando do seu chamado.",
  resolvido: "Chamado resolvido. Se o problema voltar, é só abrir um novo.",
};

const VOLTAR = {
  cliente: { href: "/cliente", rotulo: "Meus chamados" },
  tecnico: { href: "/tecnico", rotulo: "Fila de atendimento" },
  admin: { href: "/admin/chamados", rotulo: "Todos os chamados" },
};

export function DetalheChamado() {
  return (
    <ExigePerfil permitidos={["cliente", "tecnico", "admin"]}>
      <Conteudo />
    </ExigePerfil>
  );
}

function Conteudo() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const idValido = Number.isInteger(id) && id > 0;
  const usuario = useUsuario();
  const { atualizarNaLista, assumir } = useChamados();

  const [chamado, setChamado] = useState<ChamadoDetalhe | null>(null);
  const [erro, setErro] = useState<ApiError | null>(null);

  // O detalhe vem direto da API (GET /chamados/{id}), com o histórico completo.
  const carregar = useCallback(async () => {
    if (!idValido) return;
    try {
      setChamado(await api.buscarChamado(id));
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e : new ApiError("desconhecido", String(e)));
    }
  }, [id, idValido]);

  useAtualizacaoAutomatica(carregar, 15_000);

  // Depois de uma ação, busca de novo para trazer o histórico atualizado.
  const aposMudar = useCallback(
    (atualizado: Chamado) => {
      atualizarNaLista(atualizado);
      void carregar();
    },
    [atualizarNaLista, carregar],
  );

  const voltar = usuario ? VOLTAR[usuario.perfil] : VOLTAR.cliente;
  const trilha = (
    <>
      <Link href={voltar.href} className="min-w-0 truncate text-suave transition hover:text-texto">
        {voltar.rotulo}
      </Link>
      <span className="text-apagado">›</span>
      <span className="shrink-0 font-mono whitespace-nowrap text-texto">
        {idValido ? codigo(id) : "—"}
      </span>
    </>
  );

  if (!idValido || erro?.tipo === "nao_encontrado") {
    return (
      <>
        <BarraPagina trilha={trilha} />
        <EstadoVazio
          className="my-auto"
          icone={FileSearch}
          titulo="Chamado não encontrado"
          descricao="Confira o número. Se o chamado for de outra pessoa, ele não aparece para você."
          acao={
            <Link href={voltar.href} className={classesBotao("secundario")}>
              Voltar para {voltar.rotulo.toLowerCase()}
            </Link>
          }
        />
      </>
    );
  }

  if (erro && !chamado) {
    return (
      <>
        <BarraPagina trilha={trilha} />
        <ErroApi mensagem={erro.message} aoTentar={carregar} />
      </>
    );
  }

  if (!chamado) {
    return (
      <>
        <BarraPagina trilha={trilha} />
        <DetalheChamadoSkeleton />
      </>
    );
  }

  const ehEquipe = usuario?.perfil !== "cliente";

  return (
    <>
      <BarraPagina
        trilha={trilha}
        acoes={
          ehEquipe && (
            <>
              {podeRedistribuir(chamado, usuario) && (
                <Botao
                  variante="secundario"
                  onClick={async () => {
                    const atualizado = await assumir(chamado);
                    if (atualizado) aposMudar(atualizado);
                  }}
                >
                  <Hand className="size-3.5" />
                  <span className="max-sm:hidden">Assumir no lugar</span>
                </Botao>
              )}
              <BotaoProximoPasso chamado={chamado} curto="celular" aoMudar={aposMudar} />
            </>
          )
        }
      />

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Conteúdo */}
        <article className="min-w-0 flex-1 px-4 py-8 sm:px-10">
          <div className="mx-auto max-w-2xl">
            <h1 className="text-2xl font-semibold tracking-tight text-texto">{chamado.titulo}</h1>
            <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-wrap text-texto-2">
              {chamado.descricao}
            </p>

            {!ehEquipe && (
              <div className="mt-8 rounded-xl border border-linha bg-elevado/40 p-5">
                <Etapas status={chamado.status} />
                <p className="mt-5 flex items-start gap-2 text-[13px] text-texto-2">
                  <Info className="mt-0.5 size-4 shrink-0 text-destaque" />
                  {MENSAGEM_CLIENTE[chamado.status]}
                </p>
              </div>
            )}

            <Atividade chamado={chamado} />
          </div>
        </article>

        {/* Propriedades */}
        <aside className="border-t border-linha px-4 py-6 sm:px-6 lg:w-72 lg:shrink-0 lg:border-t-0 lg:border-l">
          <Propriedades chamado={chamado} aoMudar={aposMudar} />
        </aside>
      </div>
    </>
  );
}

function Propriedades({ chamado, aoMudar }: { chamado: ChamadoDetalhe; aoMudar: (c: Chamado) => void }) {
  const agora = useAgora();
  const linha = "grid grid-cols-[6.5rem_1fr] items-center gap-2 text-[13px]";
  return (
    <dl className="space-y-1">
      <div className={linha}>
        <dt className="text-suave">Status</dt>
        <dd>
          <MenuStatus chamado={chamado} comRotulo alinhar="direita" className="-ml-2" aoMudar={aoMudar} />
        </dd>
      </div>
      <div className={linha}>
        <dt className="text-suave">Prioridade</dt>
        <dd className="flex h-8 items-center gap-2 text-texto-2">
          <IconePrioridade prioridade={chamado.prioridade} />
          {PRIORIDADE[chamado.prioridade].rotulo}
        </dd>
      </div>
      <div className={linha}>
        <dt className="text-suave">Cliente</dt>
        <dd className="flex h-8 min-w-0 items-center text-texto-2">
          <Pessoa usuario={chamado.cliente} />
        </dd>
      </div>
      <div className={linha}>
        <dt className="text-suave">Técnico</dt>
        <dd className="flex h-8 min-w-0 items-center text-texto-2">
          <Pessoa usuario={chamado.tecnico} vazio="Ninguém ainda" />
        </dd>
      </div>
      <div className={linha}>
        <dt className="text-suave">Aberto em</dt>
        <dd className="flex h-8 items-center text-texto-2">{formatarData(chamado.criado_em)}</dd>
      </div>
      <div className={linha}>
        <dt className="text-suave">Esperando</dt>
        <dd className="flex h-8 items-center text-texto-2">
          {chamado.status === "resolvido" ? "—" : tempoDecorrido(chamado.criado_em, agora)}
        </dd>
      </div>
      <div className={linha}>
        <dt className="text-suave">Código</dt>
        <dd className="flex h-8 items-center font-mono text-texto-2">{codigo(chamado.id)}</dd>
      </div>
    </dl>
  );
}

/** Linha do tempo com o histórico gravado no banco: quem mudou o status, de qual para qual e quando. */
function Atividade({ chamado }: { chamado: ChamadoDetalhe }) {
  const agora = useAgora();
  return (
    <section className="mt-12 border-t border-linha pt-6">
      <h2 className="text-xs font-medium text-suave">Histórico</h2>
      <ol className="relative mt-4 space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-linha">
        {chamado.historico.map((h) => (
          <li key={h.id} className="relative flex items-start gap-3 text-[13px] text-suave">
            <span className="relative z-10 mt-[3px] flex size-[15px] shrink-0 items-center justify-center rounded-full bg-painel">
              {h.status_anterior === null ? (
                <span className="size-2 rounded-full bg-suave" />
              ) : (
                <IconeStatus status={h.status_novo} className="size-3" />
              )}
            </span>
            <span className="flex flex-1 flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <Avatar usuario={h.usuario} tamanho="xs" />
              <span className="font-medium text-texto-2">{h.usuario.nome}</span>
              {h.status_anterior === null ? (
                <>
                  abriu o chamado com prioridade
                  <span className="text-texto">{PRIORIDADE[chamado.prioridade].rotulo.toLowerCase()}</span>
                </>
              ) : (
                <>
                  mudou de <span className="text-texto">{STATUS[h.status_anterior].rotulo}</span> para
                  <span className="text-texto">{STATUS[h.status_novo].rotulo}</span>
                </>
              )}
            </span>
            <span className="shrink-0 text-xs text-apagado" title={formatarData(h.criado_em)}>
              {tempoDecorrido(h.criado_em, agora)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function DetalheChamadoSkeleton() {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <div className="flex-1 px-4 py-8 sm:px-10">
        <div className="mx-auto max-w-2xl space-y-3">
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      </div>
      <div className="space-y-3 border-linha px-6 py-6 lg:w-72 lg:border-l">
        {[1, 2, 3, 4].map((n) => (
          <Skeleton key={n} className="h-6 w-full" />
        ))}
      </div>
    </div>
  );
}
