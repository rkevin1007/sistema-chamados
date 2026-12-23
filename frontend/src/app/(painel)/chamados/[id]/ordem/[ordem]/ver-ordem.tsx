"use client";

import { ArrowLeft, FileSearch, Printer } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";
import { ExigePerfil } from "@/components/exige-perfil";
import { Botao, classesBotao, ErroApi, EstadoVazio, Folha, Pagina, Skeleton } from "@/components/ui";
import { api, ApiError, type Ordem } from "@/lib/api";
import { codigo, formatarDataCompleta, formatarTelefone } from "@/lib/format";
import { useCarregar } from "@/lib/hooks";
import { diaPorExtenso, PERIODO } from "@/lib/visita";

export function VerOrdem() {
  return (
    <ExigePerfil permitidos={["cliente", "tecnico", "admin"]}>
      <Conteudo />
    </ExigePerfil>
  );
}

function Conteudo() {
  const params = useParams<{ id: string; ordem: string }>();
  const [id, numero] = [Number(params.id), Number(params.ordem)];
  const valido = [id, numero].every((n) => Number.isInteger(n) && n > 0);
  const [ordem, setOrdem] = useState<Ordem | null>(null);
  const [erro, setErro] = useState<ApiError | null>(null);

  const carregar = useCallback(async () => {
    if (!valido) return;
    try {
      setOrdem(await api.buscarOrdem(id, numero));
      setErro(null);
    } catch (e) {
      setErro(e instanceof ApiError ? e : new ApiError("desconhecido", String(e)));
    }
  }, [id, numero, valido]);
  useCarregar(carregar);

  if (!valido || erro?.tipo === "nao_encontrado") {
    return (
      <EstadoVazio
        className="my-auto"
        icone={FileSearch}
        titulo="Ordem de serviço não encontrada"
        descricao="Confira o endereço ou abra a ordem pelo chamado."
        acao={
          <Link href="/" className={classesBotao("secundario")}>
            Voltar para o início
          </Link>
        }
      />
    );
  }
  if (erro) {
    return (
      <Pagina>
        <ErroApi mensagem={erro.message} aoTentar={carregar} />
      </Pagina>
    );
  }
  if (!ordem) return <DocumentoSkeleton />;

  return (
    <Pagina className="max-w-4xl! print:max-w-none! print:p-0!">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/chamados/${id}`} className="-ml-2 inline-flex h-10 items-center gap-2 rounded-lg px-2 font-semibold text-ligacao hover:bg-hover">
          <ArrowLeft className="size-4.5" aria-hidden />
          {codigo(id)}
        </Link>
        <Botao variante="secundario" onClick={() => window.print()}>
          <Printer className="size-4.5" aria-hidden />
          Imprimir ou salvar em PDF
        </Botao>
      </div>
      <Documento ordem={ordem} />
    </Pagina>
  );
}

/** A folha: igual na tela e no papel. */
function Documento({ ordem }: { ordem: Ordem }) {
  const { cliente, visita } = ordem;
  return (
    <Folha className="mt-3 p-5 sm:p-10 print:mt-0 print:rounded-none print:bg-white print:p-0">
      <article>
        <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b-2 border-destaque pb-5">
          <div>
            <p className="text-texto-2">Central de Chamados</p>
            <h1 className="mt-1 text-titulo font-bold tracking-tight">Ordem de serviço {ordem.id}</h1>
          </div>
          <p className="text-texto-2">{formatarDataCompleta(ordem.criado_em)}</p>
        </header>

        <dl className="mt-6 grid gap-x-10 gap-y-5 sm:grid-cols-2 print:grid-cols-2">
          <Dado rotulo="Cliente">
            {cliente.nome}
            {cliente.telefone && <span className="block font-normal text-texto-2">{formatarTelefone(cliente.telefone)}</span>}
          </Dado>
          <Dado rotulo="Técnico">{ordem.tecnico.nome}</Dado>
          <Dado rotulo="Endereço">{visita.endereco}</Dado>
          <Dado rotulo="Visita">
            <span className="block first-letter:uppercase">{diaPorExtenso(visita.data)}</span>
            <span className="block font-normal text-texto-2">
              {PERIODO[visita.periodo].rotulo}, {PERIODO[visita.periodo].descricao}
            </span>
          </Dado>
          <Dado rotulo="Chamado">
            {ordem.titulo} <span className="font-normal text-texto-2">({codigo(ordem.chamado_id)})</span>
          </Dado>
          <Dado rotulo="Resultado">{ordem.resolvido ? "Problema resolvido" : "Visita feita, falta terminar o serviço"}</Dado>
        </dl>

        <Parte titulo="O que foi feito">
          <p className="max-w-[72ch] whitespace-pre-wrap wrap-anywhere">{ordem.servico}</p>
        </Parte>
        {ordem.material && (
          <Parte titulo="Material usado">
            <p className="whitespace-pre-wrap wrap-anywhere">{ordem.material}</p>
          </Parte>
        )}
        {ordem.fotos.length > 0 && (
          <Parte titulo="Fotos">
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 print:grid-cols-4">
              {ordem.fotos.map((f, i) => (
                <li key={f.id}>
                  <a href={api.enderecoFotoOrdem(ordem, f.id)} target="_blank" rel="noreferrer" title="Abrir em tamanho maior">
                    {/* <img> comum: a foto exige login, e o otimizador do Next não envia o cookie. */}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={api.enderecoFotoOrdem(ordem, f.id)}
                      width={f.largura}
                      height={f.altura}
                      alt={`Foto ${i + 1} do serviço`}
                      className="aspect-4/3 w-full rounded-lg bg-trilho object-cover"
                    />
                  </a>
                </li>
              ))}
            </ul>
          </Parte>
        )}

        <section className="mt-9 max-w-sm break-inside-avoid">
          <h2 className="sr-only">Assinatura</h2>
          <div className="flex h-32 items-end justify-center rounded-t-lg bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={api.enderecoAssinatura(ordem)} alt={`Assinatura de ${ordem.assinado_por}`} className="max-h-full max-w-full object-contain" />
          </div>
          <p className="border-t border-texto pt-2 text-center font-semibold wrap-anywhere">{ordem.assinado_por}</p>
          <p className="text-center text-nota text-texto-2">Assinado em {formatarDataCompleta(ordem.criado_em)}</p>
        </section>
      </article>
    </Folha>
  );
}

function Dado({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-nota text-suave">{rotulo}</dt>
      <dd className="mt-0.5 font-semibold wrap-anywhere">{children}</dd>
    </div>
  );
}

function Parte({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mt-7 break-inside-avoid border-t border-linha pt-6">
      <h2 className="mb-2 text-sub font-bold">{titulo}</h2>
      {children}
    </section>
  );
}

export function DocumentoSkeleton() {
  return (
    <Pagina className="max-w-4xl!">
      <Skeleton className="mt-13 h-[36rem] w-full rounded-2xl" />
    </Pagina>
  );
}
