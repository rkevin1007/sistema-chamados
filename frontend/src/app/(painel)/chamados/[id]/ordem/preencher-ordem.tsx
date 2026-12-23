"use client";

import clsx from "clsx";
import { ArrowLeft, CalendarX, ImagePlus, X } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Assinatura, assinaturaEmPng, type Tracos } from "@/components/assinatura";
import { ExigePerfil } from "@/components/exige-perfil";
import { useToast } from "@/components/toast";
import { Botao, CabecalhoPagina, classeCampo, classesBotao, ErroFormulario, EstadoVazio, Folha, Pagina, Skeleton } from "@/components/ui";
import { api, ApiError, type Chamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { codigo } from "@/lib/format";
import { reduzirFoto } from "@/lib/imagens";
import { podePreencherOrdem } from "@/lib/regras";
import { useUsuario } from "@/lib/sessao";
import { diaDaVisita, PERIODO } from "@/lib/visita";

const MAXIMO_DE_FOTOS = 4; // o mesmo da API

export function PreencherOrdem() {
  return (
    <ExigePerfil permitidos={["tecnico", "admin"]}>
      <Conteudo />
    </ExigePerfil>
  );
}

function Conteudo() {
  const id = Number(useParams<{ id: string }>().id);
  const usuario = useUsuario();
  const { chamados } = useChamados();
  const chamado = chamados?.find((c) => c.id === id);
  const voltar = `/chamados/${id}`;

  // Guarda o primeiro resultado: a lista se atualiza sozinha e não pode fechar o formulário no meio.
  const [aberto, setAberto] = useState<Chamado | null>(null);
  if (!aberto && chamado && podePreencherOrdem(chamado, usuario)) setAberto(chamado);

  if (aberto) return <Formulario chamado={aberto} voltar={voltar} />;
  if (!chamados) {
    return (
      <Pagina>
        <Skeleton className="h-96 w-full max-w-3xl rounded-2xl" />
      </Pagina>
    );
  }
  return (
    <EstadoVazio
      className="my-auto"
      icone={CalendarX}
      titulo="Ainda não dá para preencher"
      descricao="A ordem de serviço abre no dia da visita confirmada, para o técnico responsável."
      acao={
        <Link href={voltar} className={classesBotao("secundario")}>
          Voltar para o chamado
        </Link>
      }
    />
  );
}

type FotoEscolhida = { arquivo: Blob; previa: string };

function Formulario({ chamado, voltar }: { chamado: Chamado; voltar: string }) {
  const router = useRouter();
  const notificar = useToast();
  const { recarregar } = useChamados();
  const visita = chamado.visita!;

  const [servico, setServico] = useState("");
  const [material, setMaterial] = useState("");
  const [fotos, setFotos] = useState<FotoEscolhida[]>([]);
  const [resolvido, setResolvido] = useState<boolean | null>(null);
  const [nome, setNome] = useState(chamado.cliente.nome);
  const [tracos, setTracos] = useState<Tracos>([]);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const seletor = useRef<HTMLInputElement>(null);

  // As prévias ocupam memória do navegador até serem liberadas.
  const previas = useRef<string[]>([]);
  useEffect(() => () => previas.current.forEach((p) => URL.revokeObjectURL(p)), []);

  async function escolher(arquivos: File[]) {
    setErro(null);
    if (fotos.length + arquivos.length > MAXIMO_DE_FOTOS) setErro(`Dá para enviar até ${MAXIMO_DE_FOTOS} fotos.`);
    const novas: FotoEscolhida[] = [];
    for (const arquivo of arquivos.slice(0, MAXIMO_DE_FOTOS - fotos.length)) {
      try {
        const menor = await reduzirFoto(arquivo);
        const previa = URL.createObjectURL(menor);
        previas.current.push(previa);
        novas.push({ arquivo: menor, previa });
      } catch {
        setErro(`Não foi possível abrir ${arquivo.name}. Envie uma foto em JPG, PNG ou WebP.`);
      }
    }
    setFotos((atuais) => [...atuais, ...novas].slice(0, MAXIMO_DE_FOTOS));
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (resolvido === null) return setErro("Diga se o problema foi resolvido.");
    if (tracos.length === 0) return setErro("Peça a assinatura do cliente.");
    setEnviando(true);
    setErro(null);
    try {
      const ordem = await api.registrarOrdem(chamado.id, {
        servico: servico.trim(),
        material: material.trim(),
        resolvido,
        assinado_por: nome.trim(),
        assinatura: await assinaturaEmPng(tracos),
        fotos: fotos.map((f) => f.arquivo),
      });
      void recarregar();
      notificar({
        tipo: "sucesso",
        titulo: `Ordem de serviço ${ordem.id} registrada`,
        descricao: resolvido ? "O chamado foi resolvido." : "O chamado continua com você.",
      });
      router.replace(`${voltar}/ordem/${ordem.id}`);
    } catch (err) {
      // Tudo o que foi preenchido continua na tela, para tentar de novo.
      setErro(err instanceof ApiError ? err.message : "A ordem não foi enviada. Tente de novo.");
      setEnviando(false);
    }
  }

  return (
    <Pagina className="max-w-3xl! lg:mx-0">
      <Link href={voltar} className="-ml-2 inline-flex h-10 items-center gap-2 rounded-lg px-2 font-semibold text-ligacao hover:bg-hover">
        <ArrowLeft className="size-4.5" aria-hidden />
        {codigo(chamado.id)}
      </Link>
      <div className="mt-3">
        <CabecalhoPagina titulo="Ordem de serviço" descricao={chamado.titulo} />
      </div>

      <Folha className="mt-6 p-5 sm:p-8">
        <dl className="grid gap-x-8 gap-y-4 rounded-xl bg-fundo p-4 sm:grid-cols-[auto_1fr] sm:p-5">
          <div>
            <dt className="text-nota text-suave">Visita</dt>
            <dd className="mt-0.5 font-semibold">
              {diaDaVisita(visita.data)}, {PERIODO[visita.periodo].rotulo.toLowerCase()}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-nota text-suave">Endereço</dt>
            <dd className="mt-0.5 font-semibold wrap-anywhere">{visita.endereco}</dd>
          </div>
        </dl>

        <form className="mt-7 space-y-7" onSubmit={enviar}>
          <label className="block">
            <span className="mb-1.5 block font-semibold">O que foi feito</span>
            <textarea
              required
              rows={4}
              minLength={10}
              maxLength={2000}
              value={servico}
              onChange={(e) => setServico(e.target.value)}
              placeholder="Ex.: troquei o cabo externo e testei a velocidade com o cliente"
              className={clsx(classeCampo, "field-sizing-content h-auto! min-h-28 resize-none py-2.5")}
            />
          </label>

          <label className="block">
            <span className="mb-1.5 block font-semibold">
              Material usado <span className="font-normal text-suave">(opcional)</span>
            </span>
            <textarea
              rows={2}
              maxLength={1000}
              value={material}
              onChange={(e) => setMaterial(e.target.value)}
              placeholder={"Um por linha\nEx.: 12 m de cabo de rede"}
              className={clsx(classeCampo, "field-sizing-content h-auto! min-h-18 resize-none py-2.5")}
            />
          </label>

          <div>
            <p className="font-semibold">
              Fotos do serviço <span className="font-normal text-suave">(até {MAXIMO_DE_FOTOS}, opcional)</span>
            </p>
            <input
              ref={seletor}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              hidden
              aria-label="Escolher fotos do serviço"
              onChange={(e) => {
                void escolher([...(e.target.files ?? [])]);
                e.target.value = ""; // permite escolher o mesmo arquivo de novo
              }}
            />
            <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3 sm:max-w-lg">
              {fotos.map((f, i) => (
                <li key={f.previa} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={f.previa} alt={`Foto ${i + 1}`} className="aspect-square w-full rounded-lg object-cover" />
                  <button
                    type="button"
                    onClick={() => setFotos((atuais) => atuais.filter((x) => x !== f))}
                    aria-label={`Remover foto ${i + 1}`}
                    className="absolute top-1 right-1 flex size-9 items-center justify-center rounded-lg bg-folha text-texto hover:bg-hover"
                  >
                    <X className="size-4.5" />
                  </button>
                </li>
              ))}
              {fotos.length < MAXIMO_DE_FOTOS && (
                <li>
                  <button
                    type="button"
                    onClick={() => seletor.current?.click()}
                    className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-borda-campo text-nota font-semibold text-texto-2 hover:bg-hover"
                  >
                    <ImagePlus className="size-5.5 text-ligacao" aria-hidden />
                    Adicionar foto
                  </button>
                </li>
              )}
            </ul>
          </div>

          <fieldset>
            <legend className="mb-1.5 font-semibold">O problema foi resolvido?</legend>
            <div className="grid gap-2 sm:grid-cols-2">
              <Opcao marcada={resolvido === true} aoMarcar={() => setResolvido(true)} titulo="Sim, está funcionando" detalhe="O chamado é encerrado." />
              <Opcao marcada={resolvido === false} aoMarcar={() => setResolvido(false)} titulo="Ainda falta algo" detalhe="O chamado continua com você." />
            </div>
          </fieldset>

          <div className="space-y-4 border-t border-linha pt-7">
            <label className="block sm:max-w-md">
              <span className="mb-1.5 block font-semibold">Quem está assinando</span>
              <input required minLength={3} maxLength={100} value={nome} onChange={(e) => setNome(e.target.value)} className={classeCampo} />
            </label>
            <div>
              <p className="mb-1.5 font-semibold">Assinatura</p>
              <Assinatura tracos={tracos} aoMudar={setTracos} />
            </div>
          </div>

          {erro && <ErroFormulario>{erro}</ErroFormulario>}
          <Botao type="submit" tamanho="lg" className="w-full sm:w-auto" carregando={enviando}>
            Concluir ordem de serviço
          </Botao>
        </form>
      </Folha>
    </Pagina>
  );
}

function Opcao({ marcada, aoMarcar, titulo, detalhe }: { marcada: boolean; aoMarcar: () => void; titulo: string; detalhe: string }) {
  return (
    <label
      className={clsx(
        "block rounded-lg border px-4 py-3 transition-colors",
        "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ligacao",
        marcada ? "border-ligacao bg-tinta inset-ring inset-ring-ligacao" : "border-borda-campo/60 hover:bg-hover",
      )}
    >
      <input type="radio" name="resolvido" checked={marcada} onChange={aoMarcar} className="sr-only" />
      <span className="block font-semibold">{titulo}</span>
      <span className="block text-nota text-texto-2">{detalhe}</span>
    </label>
  );
}
