"use client";

import { FileSearch, Info, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ExigePerfil } from "@/components/exige-perfil";
import { IconePrioridade, IconeStatus } from "@/components/icones";
import { BotaoProximoPasso, MenuStatus } from "@/components/menu-status";
import { BarraPagina, classesBotao, EstadoVazio, ErroApi, Etapas, Skeleton } from "@/components/ui";
import type { Chamado, StatusChamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { codigo, formatarData, PRIORIDADE, STATUS, tempoDecorrido } from "@/lib/format";
import { useAgora } from "@/lib/hooks";
import { ehMeuChamado, useMeusChamados, usePerfil } from "@/lib/perfil";

const MENSAGEM_CLIENTE: Record<StatusChamado, string> = {
  aberto: "Seu chamado está na fila. Um técnico vai começar o atendimento em breve.",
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
  const perfil = usePerfil();
  const meus = useMeusChamados();
  const { chamados, erro, carregando, recarregar } = useChamados();

  const voltar = perfil ? VOLTAR[perfil] : VOLTAR.cliente;
  const chamado = chamados?.find((c) => c.id === id);
  const podeAlterar = perfil === "tecnico" || perfil === "admin";

  const trilha = (
    <>
      <Link href={voltar.href} className="min-w-0 truncate text-suave transition hover:text-texto">
        {voltar.rotulo}
      </Link>
      <span className="text-apagado">›</span>
      <span className="shrink-0 font-mono whitespace-nowrap text-texto">{Number.isInteger(id) && id > 0 ? codigo(id) : "—"}</span>
    </>
  );

  if (erro && !chamados) {
    return (
      <>
        <BarraPagina trilha={trilha} />
        <ErroApi mensagem={erro.message} aoTentar={recarregar} />
      </>
    );
  }

  if (carregando || meus === undefined) {
    return (
      <>
        <BarraPagina trilha={trilha} />
        <DetalheChamadoSkeleton />
      </>
    );
  }

  if (!chamado) {
    return (
      <>
        <BarraPagina trilha={trilha} />
        <EstadoVazio
          className="my-auto"
          icone={FileSearch}
          titulo="Chamado não encontrado"
          descricao="Confira o número. Os chamados são apagados quando a API é reiniciada."
          acao={
            <Link href={voltar.href} className={classesBotao("secundario")}>
              Voltar para {voltar.rotulo.toLowerCase()}
            </Link>
          }
        />
      </>
    );
  }

  // Cliente só pode ver os chamados que ele mesmo abriu.
  if (perfil === "cliente" && !ehMeuChamado(meus, chamado)) {
    return (
      <>
        <BarraPagina trilha={trilha} />
        <EstadoVazio
          className="my-auto"
          icone={ShieldAlert}
          titulo="Este chamado não é seu"
          descricao="Você só pode acompanhar os chamados que abriu."
        />
      </>
    );
  }

  return (
    <>
      <BarraPagina trilha={trilha} acoes={podeAlterar && <BotaoProximoPasso chamado={chamado} curto="celular" />} />

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Conteúdo */}
        <article className="min-w-0 flex-1 px-4 py-8 sm:px-10">
          <div className="mx-auto max-w-2xl">
            <h1 className="text-2xl font-semibold tracking-tight text-texto">{chamado.titulo}</h1>
            <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-wrap text-texto-2">
              {chamado.descricao}
            </p>

            {perfil === "cliente" && (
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
          <Propriedades chamado={chamado} podeAlterar={podeAlterar} />
        </aside>
      </div>
    </>
  );
}

function Propriedades({ chamado, podeAlterar }: { chamado: Chamado; podeAlterar: boolean }) {
  const agora = useAgora();
  const linha = "grid grid-cols-[6.5rem_1fr] items-center gap-2 text-[13px]";
  return (
    <dl className="space-y-1">
      <div className={linha}>
        <dt className="text-suave">Status</dt>
        <dd>
          {podeAlterar ? (
            <MenuStatus chamado={chamado} comRotulo alinhar="direita" className="-ml-2" />
          ) : (
            <span className="flex h-8 items-center gap-2 text-texto-2">
              <IconeStatus status={chamado.status} />
              {STATUS[chamado.status].rotulo}
            </span>
          )}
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
      {podeAlterar && (
        <p className="pt-4 text-xs leading-relaxed text-apagado">
          Clique no status para mudar. Dá para desfazer pelo aviso que aparece embaixo.
        </p>
      )}
    </dl>
  );
}

/** Linha do tempo com o que a API registra: a abertura e o status atual. */
function Atividade({ chamado }: { chamado: Chamado }) {
  const agora = useAgora();
  const eventos = [
    {
      chave: "aberto",
      icone: <span className="size-2 rounded-full bg-suave" />,
      texto: (
        <>
          Chamado aberto com prioridade{" "}
          <span className="text-texto">{PRIORIDADE[chamado.prioridade].rotulo.toLowerCase()}</span>
        </>
      ),
      quando: tempoDecorrido(chamado.criado_em, agora),
    },
    ...(chamado.status !== "aberto"
      ? [
          {
            chave: "status",
            icone: <IconeStatus status={chamado.status} className="size-3" />,
            texto: (
              <>
                Status atual: <span className="text-texto">{STATUS[chamado.status].rotulo}</span>
              </>
            ),
            quando: "",
          },
        ]
      : []),
  ];

  return (
    <section className="mt-12 border-t border-linha pt-6">
      <h2 className="text-xs font-medium text-suave">Atividade</h2>
      <ol className="relative mt-4 space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-linha">
        {eventos.map((e) => (
          <li key={e.chave} className="relative flex items-start gap-3 text-[13px] text-suave">
            <span className="relative z-10 mt-[3px] flex size-[15px] shrink-0 items-center justify-center rounded-full bg-painel">
              {e.icone}
            </span>
            <span className="flex-1">{e.texto}</span>
            {e.quando && <span className="shrink-0 text-xs text-apagado">{e.quando}</span>}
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

