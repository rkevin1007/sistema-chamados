"use client";

import clsx from "clsx";
import { MessageSquareText, Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useState } from "react";
import { Janela } from "@/components/janela";
import { preencher } from "@/components/respostas-prontas";
import { useToast } from "@/components/toast";
import { Botao, CabecalhoPagina, classeCampo, ErroApi, ErroFormulario, EstadoVazio, Folha, Pagina, Skeleton } from "@/components/ui";
import { api, ApiError, type RespostaPronta } from "@/lib/api";
import { useCarregar } from "@/lib/hooks";

const EXEMPLO = { cliente: "Maria", tecnico: "Carlos" };
const mensagemDe = (e: unknown) => (e instanceof ApiError ? e.message : "Algo deu errado. Tente de novo.");

/** O administrador cuida dos textos que a equipe usa na conversa. */
export function GestaoRespostas() {
  const notificar = useToast();
  const [respostas, setRespostas] = useState<RespostaPronta[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [editando, setEditando] = useState<RespostaPronta | "nova" | null>(null);
  const [excluindo, setExcluindo] = useState<RespostaPronta | null>(null);

  const carregar = useCallback(async () => {
    try {
      setRespostas(await api.listarRespostas());
      setErro(null);
    } catch (e) {
      setErro(mensagemDe(e));
    }
  }, []);
  useCarregar(carregar);

  const nova = (
    <Botao onClick={() => setEditando("nova")}>
      <Plus className="size-4.5" aria-hidden />
      Nova resposta
    </Botao>
  );

  return (
    <Pagina>
      <CabecalhoPagina
        titulo="Respostas prontas"
        descricao="Na conversa, as dez primeiras viram botões que enviam com um toque. As outras ficam em “Mais respostas”."
        acoes={nova}
      />
      <div className="mt-6 max-w-4xl">
        {erro && !respostas ? (
          <ErroApi mensagem={erro} aoTentar={carregar} />
        ) : !respostas ? (
          <Skeleton className="h-72 w-full rounded-2xl" />
        ) : respostas.length === 0 ? (
          <EstadoVazio
            icone={MessageSquareText}
            titulo="Nenhuma resposta pronta"
            descricao="Crie a primeira com um texto que a equipe repete todo dia."
          />
        ) : (
          <Folha className="overflow-hidden">
            <ul className="divide-y divide-linha">
              {respostas.map((r) => (
                <li key={r.id} className="flex gap-3 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <h2 className="font-semibold wrap-anywhere">{r.titulo}</h2>
                    <p className="mt-1 max-w-[70ch] whitespace-pre-wrap text-texto-2 wrap-anywhere">{r.texto}</p>
                  </div>
                  <div className="-mt-1.5 -mr-2 flex shrink-0 self-start max-sm:flex-col">
                    <button
                      type="button"
                      onClick={() => setEditando(r)}
                      aria-label={`Editar ${r.titulo}`}
                      title="Editar"
                      className="flex size-10 items-center justify-center rounded-lg text-suave transition-colors hover:bg-hover hover:text-texto"
                    >
                      <Pencil className="size-4.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExcluindo(r)}
                      aria-label={`Excluir ${r.titulo}`}
                      title="Excluir"
                      className="flex size-10 items-center justify-center rounded-lg text-suave transition-colors hover:bg-hover hover:text-perigo"
                    >
                      <Trash2 className="size-4.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </Folha>
        )}
      </div>

      {editando && (
        <Formulario
          resposta={editando === "nova" ? null : editando}
          aoFechar={() => setEditando(null)}
          aoSalvar={(salva) => {
            setEditando(null);
            notificar({ tipo: "sucesso", titulo: `“${salva.titulo}” salva`, descricao: "A equipe já pode usar." });
            void carregar();
          }}
        />
      )}
      {excluindo && (
        <Excluir
          resposta={excluindo}
          aoFechar={() => setExcluindo(null)}
          aoExcluir={() => {
            setExcluindo(null);
            notificar({ tipo: "sucesso", titulo: `“${excluindo.titulo}” excluída` });
            void carregar();
          }}
        />
      )}
    </Pagina>
  );
}

function Formulario({
  resposta,
  aoFechar,
  aoSalvar,
}: {
  resposta: RespostaPronta | null;
  aoFechar: () => void;
  aoSalvar: (salva: RespostaPronta) => void;
}) {
  const [titulo, setTitulo] = useState(resposta?.titulo ?? "");
  const [texto, setTexto] = useState(resposta?.texto ?? "");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const previa = preencher(texto, EXEMPLO);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setErro(null);
    try {
      aoSalvar(await api.salvarResposta({ id: resposta?.id, titulo: titulo.trim(), texto: texto.trim() }));
    } catch (err) {
      setErro(mensagemDe(err));
      setEnviando(false);
    }
  }

  return (
    <Janela titulo={resposta ? "Editar resposta" : "Nova resposta"} aoFechar={aoFechar} className="max-w-lg">
      <form onSubmit={enviar} className="space-y-5">
        <label className="block">
          <span className="mb-1.5 block font-semibold">Título</span>
          <input
            data-foco
            required
            minLength={3}
            maxLength={60}
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex.: Reiniciar o roteador"
            className={classeCampo}
          />
        </label>
        <div>
          <label className="block">
            <span className="mb-1.5 block font-semibold">Texto</span>
            <textarea
              required
              rows={4}
              minLength={5}
              maxLength={2000}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              className={clsx(classeCampo, "field-sizing-content h-auto! max-h-64 min-h-28 resize-none py-2.5")}
            />
          </label>
          <p className="mt-1.5 text-nota text-suave">
            Escreva {"{cliente}"} ou {"{tecnico}"} onde deve entrar o primeiro nome de cada um.
          </p>
        </div>
        {previa !== texto && (
          <div>
            <p className="mb-1.5 text-nota text-suave">Como fica na conversa</p>
            <p className="rounded-2xl bg-tinta px-4 py-2.5 whitespace-pre-wrap wrap-anywhere">{previa}</p>
          </div>
        )}
        {erro && <ErroFormulario>{erro}</ErroFormulario>}
        <div className="flex justify-end gap-2 pt-1">
          <Botao variante="fantasma" onClick={aoFechar}>
            Cancelar
          </Botao>
          <Botao type="submit" carregando={enviando}>
            Salvar
          </Botao>
        </div>
      </form>
    </Janela>
  );
}

function Excluir({ resposta, aoFechar, aoExcluir }: { resposta: RespostaPronta; aoFechar: () => void; aoExcluir: () => void }) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function excluir() {
    setEnviando(true);
    try {
      await api.excluirResposta(resposta.id);
      aoExcluir();
    } catch (e) {
      setErro(mensagemDe(e));
      setEnviando(false);
    }
  }

  return (
    <Janela titulo="Excluir resposta?" aoFechar={aoFechar} className="max-w-md">
      <p className="text-texto-2">
        <span className="font-semibold text-texto">{resposta.titulo}</span> sai da lista da equipe. As mensagens já enviadas não
        mudam.
      </p>
      {erro && <ErroFormulario>{erro}</ErroFormulario>}
      <div className="mt-6 flex justify-end gap-2">
        <Botao variante="fantasma" onClick={aoFechar}>
          Cancelar
        </Botao>
        <Botao variante="perigo" onClick={() => void excluir()} carregando={enviando}>
          Excluir
        </Botao>
      </div>
    </Janela>
  );
}
