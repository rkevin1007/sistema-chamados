"use client";

import clsx from "clsx";
import { CalendarCheck, CalendarClock, CalendarPlus, ClipboardPen, MapPin } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api, ApiError, type Chamado, type Periodo } from "@/lib/api";
import { primeiroNome } from "@/lib/perfil";
import { podePreencherOrdem } from "@/lib/regras";
import { useSessao, useUsuario } from "@/lib/sessao";
import { diaDaVisita, escreverDia, jaPassou, lerDia, PERIODO, somarDias, visitaAtiva } from "@/lib/visita";
import { Janela } from "./janela";
import { useToast } from "./toast";
import { Botao, classeCampo, classesBotao, ErroFormulario } from "./ui";

const PERIODOS: Periodo[] = ["manha", "tarde"];
const DIAS_A_FRENTE = 60; // o mesmo da API

type Passo = "propor" | "confirmar" | "recusar" | "cancelar";

/**
 * A visita do chamado: o técnico responsável propõe, o cliente confirma ou pede outra data.
 * Quem só acompanha vê a data, sem botões.
 */
export function PainelVisita({ chamado, aoMudar }: { chamado: Chamado; aoMudar: (c: Chamado) => void }) {
  const usuario = useUsuario();
  const notificar = useToast();
  const [passo, setPasso] = useState<Passo | null>(null);

  const visita = visitaAtiva(chamado);
  const souCliente = usuario?.id === chamado.cliente.id;
  const souResponsavel = chamado.tecnico !== null && usuario?.id === chamado.tecnico.id;
  if (chamado.status !== "em_andamento" || (!visita && !souResponsavel)) return null;

  const fechar = () => setPasso(null);
  function concluir(atualizado: Chamado, aviso: string) {
    fechar();
    aoMudar(atualizado);
    notificar({ tipo: "sucesso", titulo: aviso });
  }

  const janelas = (
    <>
      {passo === "propor" && (
        <JanelaPropor
          chamado={chamado}
          aoFechar={fechar}
          aoConcluir={(c) => concluir(c, `Proposta enviada para ${primeiroNome(chamado.cliente.nome)}`)}
        />
      )}
      {passo === "confirmar" && (
        <JanelaConfirmar chamado={chamado} aoFechar={fechar} aoConcluir={(c) => concluir(c, "Visita confirmada")} />
      )}
      {passo === "recusar" && (
        <JanelaRecusar chamado={chamado} aoFechar={fechar} aoConcluir={(c) => concluir(c, "O técnico foi avisado")} />
      )}
      {passo === "cancelar" && (
        <JanelaCancelar chamado={chamado} aoFechar={fechar} aoConcluir={(c) => concluir(c, "Visita cancelada")} />
      )}
    </>
  );

  if (!visita) {
    return (
      <>
        <Botao variante="secundario" tamanho="lg" onClick={() => setPasso("propor")}>
          <CalendarPlus className="size-4.5" aria-hidden />
          Propor visita
        </Botao>
        {janelas}
      </>
    );
  }

  const confirmada = visita.situacao === "confirmada";
  const passou = jaPassou(visita);
  const Icone = confirmada ? CalendarCheck : CalendarClock;
  let titulo = confirmada ? "Visita marcada" : "Visita proposta";
  if (!confirmada && souCliente) titulo = "O técnico propôs uma visita";
  if (!confirmada && souResponsavel) titulo = "Esperando o cliente confirmar";

  return (
    <section
      aria-label="Visita"
      className={clsx("rounded-2xl p-4 sm:p-5", passou ? "bg-alerta-tinta" : confirmada ? "bg-sucesso-tinta" : "bg-tinta")}
    >
      <div className="flex gap-3">
        <Icone
          className={clsx("mt-0.5 size-5 shrink-0", passou ? "text-alerta" : confirmada ? "text-sucesso" : "text-ligacao")}
          aria-hidden
        />
        <div className="min-w-0">
          <h2 className="text-nota font-semibold text-texto-2">{passou ? "O dia da visita já passou" : titulo}</h2>
          <p className="text-sub font-bold">{diaDaVisita(visita.data)}</p>
          <p className="text-texto-2">
            {PERIODO[visita.periodo].rotulo}, {PERIODO[visita.periodo].descricao}
          </p>
          {visita.endereco && (
            <p className="mt-2 flex gap-1.5 text-texto-2 wrap-anywhere">
              <MapPin className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>
                <span className="sr-only">Endereço: </span>
                {visita.endereco}
              </span>
            </p>
          )}
        </div>
      </div>

      {souCliente && (
        <div className="mt-4 flex flex-wrap gap-2 *:grow">
          {!confirmada && !passou && <Botao onClick={() => setPasso("confirmar")}>Confirmar visita</Botao>}
          <Botao variante="secundario" onClick={() => setPasso("recusar")}>
            {confirmada ? "Não vou poder" : "Pedir outra data"}
          </Botao>
        </div>
      )}
      {souResponsavel && (
        <div className="mt-4 flex flex-wrap gap-2 *:grow">
          {podePreencherOrdem(chamado, usuario) && (
            <Link href={`/chamados/${chamado.id}/ordem`} className={clsx(classesBotao("primario", "lg"), "w-full px-3! max-[22.5rem]:[&>svg]:hidden")}>
              <ClipboardPen className="size-4.5 shrink-0" aria-hidden />
              Preencher ordem de serviço
            </Link>
          )}
          <Botao variante="secundario" onClick={() => setPasso("propor")}>
            Mudar data
          </Botao>
          <Botao variante="secundario" onClick={() => setPasso("cancelar")}>
            Cancelar visita
          </Botao>
        </div>
      )}
      {janelas}
    </section>
  );
}

// ---------------------------------------------------------------- Janelas

type PropsJanela = { chamado: Chamado; aoFechar: () => void; aoConcluir: (c: Chamado) => void };

/** Envia o formulário da janela e guarda o erro, se a API recusar. */
function useEnvio(aoConcluir: (c: Chamado) => void) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  async function enviar(chamar: () => Promise<Chamado>) {
    setEnviando(true);
    setErro(null);
    try {
      aoConcluir(await chamar());
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : "Não deu certo. Tente de novo.");
      setEnviando(false);
    }
  }
  return { enviando, erro, enviar };
}

function Rodape({
  aoFechar,
  enviando,
  perigo = false,
  children,
}: {
  aoFechar: () => void;
  enviando: boolean;
  perigo?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex justify-end gap-2 pt-1">
      <Botao variante="fantasma" onClick={aoFechar}>
        Voltar
      </Botao>
      <Botao type="submit" variante={perigo ? "perigo" : "primario"} carregando={enviando}>
        {children}
      </Botao>
    </div>
  );
}

const classeOpcao = (marcada: boolean) =>
  clsx(
    "rounded-lg border px-3 py-2.5 text-center transition-colors",
    "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ligacao",
    marcada ? "border-ligacao bg-tinta inset-ring inset-ring-ligacao" : "border-borda-campo/60 hover:bg-hover",
  );

const formatoSemana = new Intl.DateTimeFormat("pt-BR", { weekday: "short" });
const formatoDiaMes = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" });

function JanelaPropor({ chamado, aoFechar, aoConcluir }: PropsJanela) {
  const { enviando, erro, enviar } = useEnvio(aoConcluir);
  // Os próximos dias de trabalho ficam a um clique; o campo de data cobre o resto.
  const [hoje] = useState(() => new Date());
  const proximos = [1, 2, 3, 4, 5, 6, 7]
    .map((n) => somarDias(hoje, n))
    .filter((d) => d.getDay() !== 0)
    .map(escreverDia);
  const [data, setData] = useState(proximos[0]);
  const [periodo, setPeriodo] = useState<Periodo>("manha");

  return (
    <Janela titulo="Quando você pode ir?" aoFechar={aoFechar} className="max-w-lg">
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void enviar(() => api.proporVisita(chamado.id, data, periodo));
        }}
      >
        <fieldset>
          <legend className="mb-1.5 font-semibold">Dia</legend>
          <div className="grid grid-cols-3 gap-2">
            {proximos.map((d) => (
              <label key={d} className={classeOpcao(data === d)}>
                <input type="radio" name="dia" checked={data === d} onChange={() => setData(d)} className="sr-only" />
                <span className="block text-nota text-texto-2">{formatoSemana.format(lerDia(d)).replace(".", "")}</span>
                <span className="block font-semibold">{formatoDiaMes.format(lerDia(d)).replace(".", "")}</span>
              </label>
            ))}
          </div>
          <label className="mt-3 block">
            <span className="mb-1.5 block text-nota text-suave">Ou escolha outra data</span>
            <input
              type="date"
              required
              value={data}
              min={escreverDia(hoje)}
              max={escreverDia(somarDias(hoje, DIAS_A_FRENTE))}
              onChange={(e) => setData(e.target.value)}
              className={classeCampo}
            />
          </label>
        </fieldset>
        <fieldset>
          <legend className="mb-1.5 font-semibold">Período</legend>
          <div className="grid grid-cols-2 gap-2">
            {PERIODOS.map((p) => (
              <label key={p} className={classeOpcao(periodo === p)}>
                <input type="radio" name="periodo" checked={periodo === p} onChange={() => setPeriodo(p)} className="sr-only" />
                <span className="block font-semibold">{PERIODO[p].rotulo}</span>
                <span className="block text-nota text-texto-2">{PERIODO[p].descricao}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="text-texto-2">
          {primeiroNome(chamado.cliente.nome)} recebe a proposta na conversa, confirma e informa o endereço.
        </p>
        {erro && <ErroFormulario>{erro}</ErroFormulario>}
        <Rodape aoFechar={aoFechar} enviando={enviando}>
          Enviar proposta
        </Rodape>
      </form>
    </Janela>
  );
}

/** Dia e período, repetidos na janela para a pessoa conferir o que está respondendo. */
function Resumo({ chamado }: { chamado: Chamado }) {
  if (!chamado.visita) return null;
  return (
    <p className="rounded-lg bg-tinta px-4 py-3">
      <span className="block font-bold">{diaDaVisita(chamado.visita.data)}</span>
      <span className="text-texto-2">
        {PERIODO[chamado.visita.periodo].rotulo}, {PERIODO[chamado.visita.periodo].descricao}
      </span>
    </p>
  );
}

function JanelaConfirmar({ chamado, aoFechar, aoConcluir }: PropsJanela) {
  const { enviando, erro, enviar } = useEnvio(aoConcluir);
  const { usuario, recarregar } = useSessao();
  const salvo = usuario?.endereco ?? "";
  const [endereco, setEndereco] = useState(salvo);
  return (
    <Janela titulo="Confirmar visita" aoFechar={aoFechar} className="max-w-md">
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void enviar(async () => {
            const confirmado = await api.confirmarVisita(chamado.id, endereco.trim());
            if (!salvo) void recarregar(); // o primeiro endereço fica guardado na conta
            return confirmado;
          });
        }}
      >
        <Resumo chamado={chamado} />
        <label className="block">
          <span className="mb-1.5 block font-semibold">Endereço da visita</span>
          <textarea
            data-foco
            required
            rows={3}
            minLength={10}
            maxLength={300}
            autoComplete="street-address"
            value={endereco}
            onChange={(e) => setEndereco(e.target.value)}
            placeholder="Rua, número, complemento e bairro"
            className={clsx(classeCampo, "h-auto! resize-none py-2.5")}
          />
          <span className="mt-1.5 block text-nota text-suave">
            {salvo ? "É o endereço da sua conta. Mude aqui se a visita for em outro lugar." : "Só você e a equipe do provedor veem este endereço."}
          </span>
        </label>
        {erro && <ErroFormulario>{erro}</ErroFormulario>}
        <Rodape aoFechar={aoFechar} enviando={enviando}>
          Confirmar visita
        </Rodape>
      </form>
    </Janela>
  );
}

function JanelaRecusar({ chamado, aoFechar, aoConcluir }: PropsJanela) {
  const { enviando, erro, enviar } = useEnvio(aoConcluir);
  const [motivo, setMotivo] = useState("");
  return (
    <Janela titulo="Pedir outra data" aoFechar={aoFechar} className="max-w-md">
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void enviar(() => api.recusarVisita(chamado.id, motivo.trim()));
        }}
      >
        <label className="block">
          <span className="mb-1.5 block font-semibold">Quando fica melhor para você?</span>
          <textarea
            data-foco
            required
            rows={3}
            maxLength={500}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Ex.: na quinta à tarde ou no sábado de manhã"
            className={clsx(classeCampo, "h-auto! resize-none py-2.5")}
          />
          <span className="mt-1.5 block text-nota text-suave">O técnico recebe na conversa e propõe uma nova data.</span>
        </label>
        {erro && <ErroFormulario>{erro}</ErroFormulario>}
        <Rodape aoFechar={aoFechar} enviando={enviando}>
          Pedir outra data
        </Rodape>
      </form>
    </Janela>
  );
}

function JanelaCancelar({ chamado, aoFechar, aoConcluir }: PropsJanela) {
  const { enviando, erro, enviar } = useEnvio(aoConcluir);
  return (
    <Janela titulo="Cancelar a visita?" aoFechar={aoFechar} className="max-w-md">
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void enviar(() => api.cancelarVisita(chamado.id));
        }}
      >
        <Resumo chamado={chamado} />
        <p className="text-texto-2">
          {primeiroNome(chamado.cliente.nome)} será avisado na conversa. O chamado continua em atendimento com você.
        </p>
        {erro && <ErroFormulario>{erro}</ErroFormulario>}
        <Rodape aoFechar={aoFechar} enviando={enviando} perigo>
          Cancelar visita
        </Rodape>
      </form>
    </Janela>
  );
}
