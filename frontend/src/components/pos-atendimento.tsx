"use client";

import clsx from "clsx";
import { RotateCcw, Star } from "lucide-react";
import { useState } from "react";
import { api, ApiError, type ChamadoDetalhe } from "@/lib/api";
import { formatarData } from "@/lib/format";
import { useAgora } from "@/lib/hooks";
import { primeiroNome } from "@/lib/perfil";
import { Estrelas } from "./icones";
import { Janela } from "./janela";
import { useToast } from "./toast";
import { Botao, classeCampo, ErroFormulario } from "./ui";

const LEGENDA = ["", "Muito ruim", "Ruim", "Regular", "Bom", "Muito bom"];

type Props = { chamado: ChamadoDetalhe; aoMudar: (atualizado: ChamadoDetalhe) => void };

const mensagemDe = (e: unknown) => (e instanceof ApiError ? e.message : "Algo deu errado. Tente de novo.");

/** O que o cliente faz depois que o chamado é resolvido: dar uma nota ou reabrir. */
export function PosAtendimento(props: Props) {
  return (
    <div className="space-y-5">
      <Avaliacao {...props} />
      <ProblemaVoltou {...props} />
    </div>
  );
}

function Avaliacao({ chamado, aoMudar }: Props) {
  const notificar = useToast();
  const [editando, setEditando] = useState(chamado.nota === null);
  const [nota, setNota] = useState(chamado.nota ?? 0);
  const [comentario, setComentario] = useState(chamado.comentario_nota ?? "");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (!editando) {
    return (
      <div className="rounded-xl bg-folha p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold">Sua nota</p>
          <Botao variante="fantasma" tamanho="sm" onClick={() => setEditando(true)}>
            Mudar nota
          </Botao>
        </div>
        <Avaliado nota={nota} comentario={comentario} />
      </div>
    );
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      aoMudar(await api.avaliar(chamado.id, nota, comentario.trim()));
      setEditando(false);
      notificar({ tipo: "sucesso", titulo: "Nota enviada", descricao: "Obrigado por contar como foi." });
    } catch (err) {
      setErro(mensagemDe(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="rounded-xl bg-folha p-4">
      <fieldset>
        <legend className="font-semibold">
          {chamado.tecnico ? `Como foi o atendimento com ${primeiroNome(chamado.tecnico.nome)}?` : "Como foi o atendimento?"}
        </legend>
        <div className="mt-2 -mx-1.5 flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label
              key={n}
              title={LEGENDA[n]}
              className="flex h-11 max-w-11 flex-1 cursor-pointer items-center justify-center rounded-lg hover:bg-hover has-focus-visible:outline-2 has-focus-visible:outline-ligacao"
            >
              <input type="radio" name="nota" checked={nota === n} onChange={() => setNota(n)} className="sr-only" />
              <span className="sr-only">
                {n} de 5, {LEGENDA[n].toLowerCase()}
              </span>
              <Star
                aria-hidden
                className={clsx("size-7", n <= nota ? "fill-current text-ligacao" : "text-borda-campo")}
                strokeWidth={1.6}
              />
            </label>
          ))}
        </div>
      </fieldset>
      {nota > 0 && (
        <>
          <p className="mt-1 text-nota font-semibold text-texto-2">{LEGENDA[nota]}</p>
          <label className="mt-3 block">
            <span className="mb-1.5 block font-semibold">
              Quer contar mais? <span className="font-normal text-suave">(opcional)</span>
            </span>
            <textarea
              rows={2}
              maxLength={500}
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
              className={clsx(classeCampo, "field-sizing-content h-auto! min-h-18 resize-none py-2.5")}
            />
          </label>
          {erro && <ErroFormulario>{erro}</ErroFormulario>}
          <Botao type="submit" className="mt-3 w-full" carregando={enviando}>
            Enviar nota
          </Botao>
        </>
      )}
    </form>
  );
}

function ProblemaVoltou({ chamado, aoMudar }: Props) {
  const agora = useAgora();
  const notificar = useToast();
  const [aberta, setAberta] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (!chamado.reabrir_ate || agora === null) return null;
  if (Date.parse(chamado.reabrir_ate) < agora) {
    return <p className="text-texto-2">O prazo para reabrir terminou. Se o problema voltar, abra um novo chamado.</p>;
  }

  async function reabrir(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      const atualizado = await api.reabrir(chamado.id, motivo.trim());
      setAberta(false);
      notificar({
        tipo: "sucesso",
        titulo: "Chamado reaberto",
        descricao: atualizado.tecnico ? `${primeiroNome(atualizado.tecnico.nome)} já recebeu o seu aviso.` : undefined,
      });
      aoMudar(atualizado);
    } catch (err) {
      setErro(mensagemDe(err));
      setEnviando(false);
    }
  }

  return (
    <div>
      <Botao variante="secundario" tamanho="lg" className="w-full" onClick={() => setAberta(true)}>
        <RotateCcw className="size-4.5" aria-hidden />O problema voltou
      </Botao>
      <p className="mt-2 text-nota text-suave">Você pode reabrir até {formatarData(chamado.reabrir_ate)}.</p>
      {aberta && (
        <Janela titulo="O problema voltou" aoFechar={() => setAberta(false)} className="max-w-lg">
          <form onSubmit={reabrir} className="space-y-4">
            <label className="block">
              <span className="mb-1.5 block font-semibold">O que está acontecendo?</span>
              <textarea
                required
                data-foco
                rows={3}
                minLength={5}
                maxLength={1000}
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Ex.: a internet caiu de novo hoje cedo"
                className={clsx(classeCampo, "field-sizing-content h-auto! min-h-24 resize-none py-2.5")}
              />
            </label>
            {erro && <ErroFormulario>{erro}</ErroFormulario>}
            <Botao type="submit" tamanho="lg" className="w-full" carregando={enviando}>
              Reabrir chamado
            </Botao>
          </form>
        </Janela>
      )}
    </div>
  );
}

/** A nota já dada: estrelas e o comentário. É o que a equipe também vê. */
export function Avaliado({ nota, comentario }: { nota: number; comentario: string | null }) {
  return (
    <>
      <Estrelas nota={nota} className="mt-1.5" />
      {comentario && <p className="mt-2 whitespace-pre-wrap text-texto-2 wrap-anywhere">{comentario}</p>}
    </>
  );
}
