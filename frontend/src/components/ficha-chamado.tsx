"use client";

import clsx from "clsx";
import { ChevronRight, ClipboardCheck, FileSearch, Hand, MapPin, Phone, Router } from "lucide-react";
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
import { BotaoProximoPasso } from "./botao-proximo-passo";
import { Conversa } from "./conversa";
import { EtiquetaPrioridade } from "./icones";
import { PainelVisita } from "./painel-visita";
import { Pessoa } from "./pessoa";
import { Avaliado, PosAtendimento } from "./pos-atendimento";
import { Trajeto } from "./trajeto";
import { Botao, EstadoVazio, ErroApi, Skeleton } from "./ui";

/**
 * O chamado completo, na página /chamados/12. No computador, a conversa fica à esquerda e a
 * situação com o próximo passo, à direita. No celular, tudo em uma coluna, na mesma ordem do código.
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

  const resolvidoEm = historico?.findLast((h) => h.status_novo === "resolvido")?.criado_em;

  // A lista muda antes do detalhe: só mostra quando os dois concordam que terminou.
  const avaliavel = chamado.status === "resolvido" && detalhe?.status === "resolvido" ? detalhe : null;

  return (
    <article>
      <header>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-nota text-suave">
          <EtiquetaPrioridade prioridade={chamado.prioridade} />
          <span className="font-semibold text-texto-2">{codigo(chamado.id)}</span>
          <span>aberto {tempoDecorrido(chamado.criado_em, agora)}</span>
        </div>
        <h1 className="mt-2 text-titulo font-bold tracking-tight wrap-anywhere">{chamado.titulo}</h1>
      </header>

      <div className="mt-6 grid gap-x-6 gap-y-7 lg:grid-cols-[minmax(0,1fr)_17.5rem] xl:gap-x-8 xl:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr]">
        {/* Situação e o que fazer agora */}
        <section aria-label="Situação" className="rounded-2xl bg-fundo p-5 lg:col-start-2">
          <Trajeto status={chamado.status} notas={atendendo ? undefined : notas} />
          {/* No celular, durante o atendimento, quem conta a situação é a conversa logo abaixo. */}
          <div className={clsx("mt-5", atendendo && "max-lg:hidden")}>
            <p className="text-sub font-bold">{estado.titulo}</p>
            <p className="mt-0.5 text-texto-2">{estado.detalhe}</p>
          </div>
          {!ehCliente && (
            <div className="mt-5 flex flex-wrap gap-2 empty:hidden *:grow">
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
              <PainelVisita chamado={chamado} aoMudar={aposMudar} />
            </div>
          )}
          {ehCliente && (
            <div className="mt-5 empty:hidden">
              <PainelVisita chamado={chamado} aoMudar={aposMudar} />
              {avaliavel && (
                <PosAtendimento
                  // Resolvido de novo depois de reabrir: a avaliação começa do zero.
                  key={avaliavel.reabrir_ate}
                  chamado={avaliavel}
                  aoMudar={(atualizado) => {
                    setDetalhe(atualizado);
                    aposMudar(atualizado);
                  }}
                />
              )}
            </div>
          )}
        </section>

        {/* Com o atendimento iniciado, o relato vira a primeira mensagem da conversa. */}
        <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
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
            <section className="rounded-2xl border border-linha p-5 sm:p-6">
              <h2 className="font-bold">{ehCliente ? "O que você relatou" : "O que o cliente relatou"}</h2>
              <p className="mt-2 max-w-[68ch] text-[1rem] leading-relaxed whitespace-pre-wrap text-texto-2 wrap-anywhere">
                {chamado.descricao}
              </p>
            </section>
          )}
        </div>

        <div className="space-y-6 lg:col-start-2">
          <dl className="space-y-5">
            <div>
              <dt className="text-nota text-suave">Motivo</dt>
              <dd className="mt-1">
                <span className="font-semibold">{categoria.rotulo}</span>
                {!ehCliente && chamado.status !== "resolvido" && (
                  <span className="block text-texto-2">{categoria.dica}</span>
                )}
              </dd>
            </div>
            {!ehCliente && <Prazo chamado={chamado} resolvidoEm={resolvidoEm} agora={agora} />}
            {!ehCliente && avaliavel?.nota && (
              <div>
                <dt className="text-nota text-suave">Nota do cliente</dt>
                <dd>
                  <Avaliado nota={avaliavel.nota} comentario={avaliavel.comentario_nota} />
                </dd>
              </div>
            )}
            <div>
              <dt className="text-nota text-suave">Cliente</dt>
              <dd className="mt-1.5 font-semibold">
                <Pessoa usuario={chamado.cliente} className="max-w-full" />
              </dd>
              {!ehCliente && detalhe && <Contato cliente={detalhe.cliente} />}
            </div>
            <div>
              <dt className="text-nota text-suave">Técnico responsável</dt>
              <dd className="mt-1.5 font-semibold">
                <Pessoa usuario={chamado.tecnico} vazio="Ninguém ainda" className="max-w-full" />
              </dd>
            </div>
          </dl>
          {!!detalhe?.ordens.length && <Ordens chamadoId={id} ordens={detalhe.ordens} />}
          <Historico historico={historico} />
        </div>
      </div>
    </article>
  );
}

/** Só para a equipe: até quando resolver e, no fim, se deu tempo. */
function Prazo({ chamado, resolvidoEm, agora }: { chamado: Chamado; resolvidoEm?: string; agora: number | null }) {
  const situacao = situacaoDoPrazo(chamado, agora);
  let resultado: string | null = null;
  if (chamado.status === "resolvido" && resolvidoEm) {
    resultado = Date.parse(resolvidoEm) <= Date.parse(chamado.prazo) ? "Resolvido no prazo" : "Resolvido depois do prazo";
  }
  return (
    <div>
      <dt className="text-nota text-suave">Prazo</dt>
      <dd className="mt-1">
        <span className="font-semibold">{formatarData(chamado.prazo)}</span>
        {situacao && (
          <span className={clsx("block first-letter:uppercase", COR_PRAZO[situacao.nivel], situacao.nivel !== "em_dia" && "font-semibold")}>
            {situacao.texto}
          </span>
        )}
        {resultado && <span className="block text-texto-2">{resultado}</span>}
      </dd>
    </div>
  );
}

function Ordens({ chamadoId, ordens }: { chamadoId: number; ordens: OrdemResumo[] }) {
  return (
    <section>
      <h2 className="font-bold">{ordens.length === 1 ? "Ordem de serviço" : "Ordens de serviço"}</h2>
      <ul className="mt-2 space-y-2">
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
    </section>
  );
}

/** Como falar com o cliente e aonde ir. No celular, tocar no telefone já liga. */
function Contato({ cliente }: { cliente: ClienteDoChamado }) {
  const { telefone, endereco, plano } = cliente;
  if (!telefone && !endereco && !plano) {
    return <dd className="mt-1.5 text-suave">Ainda não informou telefone nem endereço.</dd>;
  }
  const icone = "mt-0.5 size-4 shrink-0 text-suave";
  return (
    <>
      {telefone && (
        <dd className="mt-1">
          <a
            href={`tel:+55${telefone}`}
            className="-mx-2 inline-flex min-h-10 items-center gap-2 rounded-lg px-2 font-semibold text-ligacao hover:bg-hover"
          >
            <Phone className="size-4 shrink-0" aria-hidden />
            <span className="sr-only">Ligar para </span>
            {formatarTelefone(telefone)}
          </a>
        </dd>
      )}
      {endereco && (
        <dd className="mt-1 flex gap-2 text-texto-2 wrap-anywhere">
          <MapPin className={icone} aria-hidden />
          <span>
            <span className="sr-only">Endereço: </span>
            {endereco}
          </span>
        </dd>
      )}
      {plano && (
        <dd className="mt-2 flex gap-2 text-texto-2 wrap-anywhere">
          <Router className={icone} aria-hidden />
          <span>
            <span className="sr-only">Plano: </span>
            {plano}
          </span>
        </dd>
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
    <section className="border-t border-linha pt-6">
      <h2 className="font-bold">Histórico</h2>
      {historico === null ? (
        <Skeleton className="mt-3 h-5 w-64" />
      ) : (
        <ol className="mt-3 space-y-2.5">
          {historico.map((h) => (
            <li key={h.id} className="flex flex-wrap gap-x-4 sm:flex-nowrap lg:flex-wrap">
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
