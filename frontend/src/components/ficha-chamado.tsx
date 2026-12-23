"use client";

import clsx from "clsx";
import { ChevronRight, ClipboardCheck, Clock, FileSearch, Hand, MapPin, Phone, Router } from "lucide-react";
import Link from "next/link";
import { useCallback, useState } from "react";
import { api, ApiError, type Chamado, type ChamadoDetalhe, type ClienteDoChamado, type OrdemResumo, type StatusChamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { CATEGORIA, codigo, formatarData, formatarTelefone, ORDEM_STATUS, tempoDecorrido } from "@/lib/format";
import { useAgora, useAtualizacaoAutomatica } from "@/lib/hooks";
import { primeiroNome } from "@/lib/perfil";
import { COR_PRAZO, situacaoDoPrazo } from "@/lib/prazo";
import { podeRedistribuir, situacao } from "@/lib/regras";
import { useUsuario } from "@/lib/sessao";
import { visitaAtiva } from "@/lib/visita";
import { BotaoProximoPasso } from "./botao-proximo-passo";
import { Conversa } from "./conversa";
import { EtiquetaPrioridade } from "./icones";
import { PainelVisita } from "./painel-visita";
import { Pessoa } from "./pessoa";
import { Avaliado, PosAtendimento } from "./pos-atendimento";
import { Trajeto } from "./trajeto";
import { Botao, EstadoVazio, ErroApi, Skeleton } from "./ui";

/**
 * O chamado completo, na página /chamados/12: o que fazer agora no alto, a conversa à esquerda e a
 * ficha à direita. No celular, tudo em uma coluna, na mesma ordem do código.
 * Use com key={id}, para começar do zero ao trocar de chamado.
 */
export function FichaChamado({
  id,
  acaoNaoEncontrado,
}: {
  id: number;
  acaoNaoEncontrado?: React.ReactNode;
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
      setAcabouDeAssumir(!atualizado.visita && atualizado.status === "em_andamento" && atualizado.tecnico?.id === usuario?.id);
      void carregar();
    },
    [atualizarNaLista, carregar, usuario?.id],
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

  const ehCliente = usuario?.perfil === "cliente";
  const meu = chamado.tecnico !== null && chamado.tecnico.id === usuario?.id;
  const estado = situacao(chamado, usuario);
  const atendendo = chamado.status === "em_andamento";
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

  const resolvidoEm = historico?.findLast((h) => h.status_novo === "resolvido")?.criado_em;

  // A lista muda antes do detalhe: só mostra quando os dois concordam que terminou.
  const avaliavel = chamado.status === "resolvido" && detalhe?.status === "resolvido" ? detalhe : null;

  // A visita combinada e a avaliação ficam em destaque, antes da ficha. No celular, antes da conversa.
  const visita = visitaAtiva(chamado);
  const temDestaque = visita !== null || (ehCliente && avaliavel !== null);

  return (
    <article>
      <header className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
        <div className="min-w-0 flex-1 basis-80">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-nota text-suave">
            <EtiquetaPrioridade prioridade={chamado.prioridade} />
            {!ehCliente && <EtiquetaPrazo chamado={chamado} agora={agora} />}
            <span className="whitespace-nowrap">
              <span className="mr-3 font-semibold text-texto-2">{codigo(chamado.id)}</span>
              aberto {tempoDecorrido(chamado.criado_em, agora)}
            </span>
          </div>
          <h1 className="mt-2 text-titulo font-bold tracking-tight wrap-anywhere">{chamado.titulo}</h1>
        </div>
        <div className="w-full xl:w-[25rem]">
          <Trajeto status={chamado.status} notas={atendendo ? undefined : notas} />
        </div>
      </header>

      {/* O que está acontecendo e o que fazer agora. */}
      <section
        aria-label="Situação"
        className={clsx(
          "mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-2xl bg-fundo p-4 sm:px-5",
          // No celular, durante o atendimento, quem conta a situação é a conversa logo abaixo.
          atendendo && ehCliente && "max-lg:hidden",
        )}
      >
        <div className={clsx("min-w-0 flex-1 basis-72", atendendo && meu && "max-lg:hidden")}>
          <p className="text-sub font-bold">{estado.titulo}</p>
          <p className="mt-0.5 max-w-[80ch] text-texto-2">{estado.detalhe}</p>
        </div>
        {!ehCliente && (
          <div className="flex flex-wrap gap-2 empty:hidden max-lg:w-full max-lg:*:grow">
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
            {!visita && <PainelVisita chamado={chamado} aoMudar={aposMudar} />}
          </div>
        )}
      </section>

      <div
        className={clsx(
          "mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_21rem]",
          temDestaque && "lg:grid-rows-[auto_1fr]",
        )}
      >
        {temDestaque && (
          <div className="min-w-0 lg:col-start-2">
            {visita && <PainelVisita chamado={chamado} aoMudar={aposMudar} />}
            {ehCliente && avaliavel && (
              <div className="rounded-2xl bg-fundo p-4">
                <PosAtendimento
                  // Resolvido de novo depois de reabrir: a avaliação começa do zero.
                  key={avaliavel.reabrir_ate}
                  chamado={avaliavel}
                  aoMudar={(atualizado) => {
                    setDetalhe(atualizado);
                    aposMudar(atualizado);
                  }}
                />
              </div>
            )}
          </div>
        )}

        {/* Com o atendimento iniciado, o relato vira a primeira mensagem da conversa. */}
        <div className={clsx("min-w-0 lg:col-start-1 lg:row-start-1", temDestaque && "lg:row-span-2")}>
          {/* Se a ficha for mais alta, a conversa acompanha a rolagem da página. */}
          <div className="lg:sticky lg:top-4">
            {temConversa ? (
              <Conversa
                chamado={chamado}
                abrirPronta={acabouDeAssumir}
                aoFechar={() => {
                  void carregar();
                  void recarregar();
                }}
              />
            ) : (
              <section className="rounded-2xl border border-linha">
                <h2 className="border-b border-linha px-4 py-3 font-bold sm:px-5">
                  {ehCliente ? "O que você relatou" : "O que o cliente relatou"}
                </h2>
                <p className="max-w-[68ch] p-4 text-[1rem] leading-relaxed whitespace-pre-wrap text-texto-2 wrap-anywhere sm:p-5">
                  {chamado.descricao}
                </p>
              </section>
            )}
          </div>
        </div>

        {/* A ficha: uma superfície só, com um assunto por bloco. */}
        <div className="min-w-0 divide-y divide-linha self-start rounded-2xl border border-linha lg:col-start-2">
          {ehCliente ? (
            <Bloco titulo="Técnico responsável">
              <Pessoa usuario={chamado.tecnico} tamanho="md" vazio="Ninguém ainda" className="max-w-full font-semibold" />
            </Bloco>
          ) : (
            <Bloco titulo="Cliente">
              <Pessoa usuario={chamado.cliente} tamanho="md" className="max-w-full font-semibold" />
              {detalhe && <Contato cliente={detalhe.cliente} />}
            </Bloco>
          )}

          <Bloco titulo="Detalhes">
            <dl className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-3 gap-y-2.5">
              <Linha rotulo="Motivo">{CATEGORIA[chamado.categoria].rotulo}</Linha>
              {!ehCliente && (
                <>
                  <Linha rotulo="Prazo">
                    {formatarData(chamado.prazo)}
                    {chamado.status === "resolvido" && resolvidoEm && (
                      <span className="block font-normal text-texto-2">
                        {Date.parse(resolvidoEm) <= Date.parse(chamado.prazo) ? "Resolvido no prazo" : "Resolvido depois do prazo"}
                      </span>
                    )}
                  </Linha>
                  <Linha rotulo="Técnico">{chamado.tecnico?.nome ?? <span className="text-suave">Ninguém ainda</span>}</Linha>
                  {avaliavel?.nota && (
                    <Linha rotulo="Nota">
                      <Avaliado nota={avaliavel.nota} comentario={avaliavel.comentario_nota} />
                    </Linha>
                  )}
                </>
              )}
            </dl>
          </Bloco>

          {!!detalhe?.ordens.length && <Ordens chamadoId={id} ordens={detalhe.ordens} />}
          <Historico historico={historico} />
        </div>
      </div>
    </article>
  );
}

/** Um assunto da ficha. */
function Bloco({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="p-4 sm:p-5">
      <h2 className="mb-3 font-bold">{titulo}</h2>
      {children}
    </section>
  );
}

function Linha({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="text-suave">{rotulo}</dt>
      <dd className="font-semibold wrap-anywhere">{children}</dd>
    </>
  );
}

/** Quanto falta para o prazo, só para a equipe. Ganha cor de fundo quando já venceu. */
function EtiquetaPrazo({ chamado, agora }: { chamado: Chamado; agora: number | null }) {
  const prazo = situacaoDoPrazo(chamado, agora);
  if (!prazo) return null;
  return (
    <span
      className={clsx(
        "inline-flex h-7 items-center gap-1.5 font-semibold whitespace-nowrap",
        COR_PRAZO[prazo.nivel],
        prazo.nivel === "vencido" && "rounded-md bg-perigo-tinta px-2",
      )}
    >
      <Clock className="size-3.5" aria-hidden />
      <span className="first-letter:uppercase">{prazo.texto}</span>
    </span>
  );
}

function Ordens({ chamadoId, ordens }: { chamadoId: number; ordens: OrdemResumo[] }) {
  return (
    <Bloco titulo={ordens.length === 1 ? "Ordem de serviço" : "Ordens de serviço"}>
      <ul className="space-y-2">
        {ordens.map((o) => (
          <li key={o.id}>
            <Link
              href={`/chamados/${chamadoId}/ordem/${o.id}`}
              className="flex items-center gap-3 rounded-xl bg-tinta px-4 py-3 transition-colors hover:bg-hover"
            >
              <ClipboardCheck className="size-5 shrink-0 text-ligacao" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">OS {o.id}</span>
                <span className="block text-nota text-texto-2">
                  {formatarData(o.criado_em)}, {o.resolvido ? "assinada" : "falta terminar"}
                </span>
              </span>
              <ChevronRight className="size-4.5 text-suave" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </Bloco>
  );
}

/** Como falar com o cliente e aonde ir. No celular, tocar no telefone já liga. */
function Contato({ cliente }: { cliente: ClienteDoChamado }) {
  const { telefone, endereco, plano } = cliente;
  if (!telefone && !endereco && !plano) {
    return <p className="mt-3 text-suave">Ainda não informou telefone nem endereço.</p>;
  }
  const icone = "mt-0.5 size-4 shrink-0 text-suave";
  return (
    <>
      {telefone && (
        <div className="mt-2">
          <a
            href={`tel:+55${telefone}`}
            className="-mx-2 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 font-semibold text-ligacao hover:bg-hover"
          >
            <Phone className="size-4 shrink-0" aria-hidden />
            <span className="sr-only">Ligar para </span>
            {formatarTelefone(telefone)}
          </a>
        </div>
      )}
      {endereco && (
        <div className="mt-1 flex gap-2 text-texto-2 wrap-anywhere">
          <MapPin className={icone} aria-hidden />
          <span>
            <span className="sr-only">Endereço: </span>
            {endereco}
          </span>
        </div>
      )}
      {plano && (
        <div className="mt-2 flex gap-2 text-texto-2 wrap-anywhere">
          <Router className={icone} aria-hidden />
          <span>
            <span className="sr-only">Plano: </span>
            {plano}
          </span>
        </div>
      )}
    </>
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
    <Bloco titulo="Histórico">
      {historico === null ? (
        <Skeleton className="h-5 w-48" />
      ) : (
        <ol>
          {historico.map((h, i) => {
            const ultimo = i === historico.length - 1;
            return (
              <li key={h.id} className={clsx("relative pl-6", !ultimo && "pb-4")}>
                {!ultimo && <span aria-hidden className="absolute top-3 -bottom-1.5 left-[4.5px] w-px bg-trilho" />}
                <span
                  aria-hidden
                  className={clsx("absolute top-1.5 left-0 size-2.5 rounded-full", ultimo ? "bg-destaque" : "bg-trilho")}
                />
                <p className="text-texto-2">
                  <span className="font-semibold text-texto" title={h.usuario.nome}>
                    {primeiroNome(h.usuario.nome)}
                  </span>{" "}
                  {h.status_anterior === null ? "abriu o chamado" : MUDANCA[h.status_novo]}
                </p>
                <time dateTime={h.criado_em} className="block text-nota text-suave tabular-nums">
                  {formatarData(h.criado_em)}
                </time>
              </li>
            );
          })}
        </ol>
      )}
    </Bloco>
  );
}

export function FichaSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="h-5 w-56" />
      <Skeleton className="mt-3 h-8 w-2/5" />
      <Skeleton className="mt-6 h-20 w-full rounded-2xl" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_21rem]">
        <Skeleton className="h-96 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-2xl" />
      </div>
    </div>
  );
}
