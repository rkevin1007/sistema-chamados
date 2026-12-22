"use client";

import clsx from "clsx";
import { FileSearch, Hand } from "lucide-react";
import { useCallback, useState } from "react";
import { api, ApiError, type Chamado, type ChamadoDetalhe, type StatusChamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { CATEGORIA, codigo, formatarData, ORDEM_STATUS, tempoDecorrido } from "@/lib/format";
import { useAgora, useAtualizacaoAutomatica } from "@/lib/hooks";
import { primeiroNome } from "@/lib/perfil";
import { podeRedistribuir, situacao } from "@/lib/regras";
import { useUsuario } from "@/lib/sessao";
import { BotaoProximoPasso } from "./botao-proximo-passo";
import { Conversa } from "./conversa";
import { EtiquetaPrioridade } from "./icones";
import { Pessoa } from "./pessoa";
import { Trajeto } from "./trajeto";
import { Botao, EstadoVazio, ErroApi, Skeleton } from "./ui";

/**
 * O chamado completo: situação, próximo passo, relato e histórico.
 * Aparece ao lado da fila (técnico e admin) e na página /chamados/12.
 * Use com key={id}, para começar do zero ao trocar de chamado.
 */
export function FichaChamado({
  id,
  comoPagina = false,
  acaoNaoEncontrado,
  aoMudar,
}: {
  id: number;
  /** Na página própria o título é o h1. Ao lado da fila, é um h2. */
  comoPagina?: boolean;
  acaoNaoEncontrado?: React.ReactNode;
  aoMudar?: (c: Chamado) => void;
}) {
  const usuario = useUsuario();
  const agora = useAgora();
  const { chamados, atualizarNaLista, assumir, recarregar } = useChamados();
  const idValido = Number.isInteger(id) && id > 0;

  const [detalhe, setDetalhe] = useState<ChamadoDetalhe | null>(null);
  const [erro, setErro] = useState<ApiError | null>(null);
  const [acabouDeAssumir, setAcabouDeAssumir] = useState(false);

  // O detalhe vem direto da API (GET /chamados/{id}), com o histórico completo.
  const carregar = useCallback(async () => {
    if (!idValido) return;
    try {
      setDetalhe(await api.buscarChamado(id));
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
      setAcabouDeAssumir(atualizado.status === "em_andamento" && atualizado.tecnico?.id === usuario?.id);
      void carregar();
      aoMudar?.(atualizado);
    },
    [atualizarNaLista, carregar, aoMudar, usuario?.id],
  );

  // Enquanto o detalhe não chega, mostra o que a lista já sabe (sem piscar a tela).
  // A lista também recebe a mudança de status na hora, antes da resposta da API.
  const naLista = chamados?.find((c) => c.id === id);
  const chamado: Chamado | null = naLista ?? detalhe;
  const historico = detalhe?.historico ?? null;

  if (!idValido || erro?.tipo === "nao_encontrado") {
    return (
      <EstadoVazio
        className="my-auto"
        icone={FileSearch}
        titulo="Chamado não encontrado"
        descricao="Confira o número. Se o chamado for de outra pessoa, ele não aparece para você."
        acao={acaoNaoEncontrado}
      />
    );
  }
  if (erro && !chamado) return <ErroApi mensagem={erro.message} aoTentar={carregar} />;
  if (!chamado) return <FichaSkeleton />;

  const Titulo = comoPagina ? "h1" : "h2";
  const ehCliente = usuario?.perfil === "cliente";
  const estado = situacao(chamado, usuario);
  const atendendo = chamado.status === "em_andamento";
  const categoria = CATEGORIA[chamado.categoria];
  // Reaberto e ainda aguardando também mostra o que já foi conversado.
  const temConversa = chamado.status !== "aberto" || chamado.tecnico !== null;

  // Quando o chamado passou por cada parada (a última vez, se foi reaberto).
  // Paradas à frente da atual ficam sem data, mesmo que o histórico tenha uma.
  const notas: Partial<Record<StatusChamado, string>> = {};
  for (const h of historico ?? []) {
    if (ORDEM_STATUS.indexOf(h.status_novo) <= ORDEM_STATUS.indexOf(chamado.status)) {
      notas[h.status_novo] = formatarData(h.criado_em);
    }
  }

  return (
    <article className="space-y-8">
      <header>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-nota text-suave">
          <EtiquetaPrioridade prioridade={chamado.prioridade} />
          <span className="font-semibold text-texto-2">{codigo(chamado.id)}</span>
          <span>aberto {tempoDecorrido(chamado.criado_em, agora)}</span>
        </div>
        <Titulo className="mt-2.5 text-titulo font-bold tracking-tight wrap-anywhere">{chamado.titulo}</Titulo>
      </header>

      {/* Situação e o que fazer agora */}
      <section aria-label="Situação" className="rounded-2xl bg-fundo p-5 sm:p-6">
        {!atendendo && <Trajeto status={chamado.status} notas={notas} />}
        <div className={clsx("flex flex-wrap items-center gap-x-6 gap-y-4", !atendendo && "mt-6")}>
          <div className={clsx("min-w-0 flex-1", atendendo ? "basis-72" : "basis-64")}>
            {/* Durante o atendimento quem conta a situação é a conversa: aqui fica só o essencial. */}
            {atendendo ? (
              <Trajeto status={chamado.status} />
            ) : (
              <>
                <p className="text-sub font-bold">{estado.titulo}</p>
                <p className="mt-0.5 text-texto-2">{estado.detalhe}</p>
              </>
            )}
          </div>
          {!ehCliente && (
            <div className="flex flex-wrap items-center gap-2">
              <BotaoProximoPasso chamado={chamado} aoMudar={aposMudar} />
              {podeRedistribuir(chamado, usuario) && (
                <Botao
                  variante="secundario"
                  tamanho="lg"
                  onClick={async () => {
                    const atualizado = await assumir(chamado);
                    if (atualizado) aposMudar(atualizado);
                  }}
                >
                  <Hand className="size-4.5" aria-hidden />
                  Passar para mim
                </Botao>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Com o atendimento iniciado, o relato vira a primeira mensagem da conversa. */}
      {temConversa && (
        <Conversa
          chamado={chamado}
          abrirPronta={acabouDeAssumir}
          aoFechar={() => {
            void carregar();
            void recarregar();
          }}
        />
      )}
      {!temConversa && (
        <section>
          <h3 className="font-bold">{ehCliente ? "O que você relatou" : "O que o cliente relatou"}</h3>
          <p className="mt-2 max-w-[68ch] text-[1rem] leading-relaxed whitespace-pre-wrap text-texto-2 wrap-anywhere">
            {chamado.descricao}
          </p>
        </section>
      )}

      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <div className="min-w-0 sm:col-span-2">
          <dt className="text-nota text-suave">Motivo</dt>
          <dd className="mt-1">
            <span className="font-semibold">{categoria.rotulo}</span>
            {!ehCliente && chamado.status !== "resolvido" && (
              <span className="block text-texto-2">{categoria.dica}</span>
            )}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-nota text-suave">Cliente</dt>
          <dd className="mt-1.5 font-semibold">
            <Pessoa usuario={chamado.cliente} className="max-w-full" />
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-nota text-suave">Técnico responsável</dt>
          <dd className="mt-1.5 font-semibold">
            <Pessoa usuario={chamado.tecnico} vazio="Ninguém ainda" className="max-w-full" />
          </dd>
        </div>
      </dl>

      <Historico historico={historico} />
    </article>
  );
}

const MUDANCA: Record<StatusChamado, string> = {
  aberto: "reabriu o chamado",
  em_andamento: "começou o atendimento",
  resolvido: "marcou como resolvido",
};

/** Histórico gravado no banco: quem mudou o status, para qual e quando. */
function Historico({ historico }: { historico: ChamadoDetalhe["historico"] | null }) {
  return (
    <section className="border-t border-linha pt-6">
      <h3 className="font-bold">Histórico</h3>
      {historico === null ? (
        <Skeleton className="mt-3 h-5 w-64" />
      ) : (
        <ol className="mt-3 space-y-2.5">
          {historico.map((h) => (
            <li key={h.id} className="flex flex-wrap gap-x-4 sm:flex-nowrap">
              <time dateTime={h.criado_em} className="w-32 shrink-0 text-suave tabular-nums">
                {formatarData(h.criado_em)}
              </time>
              <span className="min-w-0 text-texto-2">
                <span className="font-semibold text-texto" title={h.usuario.nome}>
                  {primeiroNome(h.usuario.nome)}
                </span>{" "}
                {h.status_anterior === null ? "abriu o chamado" : MUDANCA[h.status_novo]}
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function FichaSkeleton() {
  return (
    <div className="space-y-8" aria-hidden>
      <div className="space-y-3">
        <Skeleton className="h-5 w-56" />
        <Skeleton className="h-8 w-3/4" />
      </div>
      <Skeleton className="h-44 w-full rounded-2xl" />
      <div className="space-y-2">
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-4/5" />
      </div>
    </div>
  );
}
