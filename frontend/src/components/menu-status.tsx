"use client";

import clsx from "clsx";
import { Check, CheckCircle2, Hand, PlayCircle, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import type { Chamado, StatusChamado } from "@/lib/api";
import { useChamados } from "@/lib/chamados";
import { ORDEM_STATUS, STATUS } from "@/lib/format";
import { proximaAcao, statusPermitidos, type Acao } from "@/lib/regras";
import { useUsuario } from "@/lib/sessao";
import { IconeStatus } from "./icones";
import { classesBotao, Tecla } from "./ui";

/**
 * Botão com o status atual que abre uma lista para trocar.
 * Só ficam ativos os status que o seu perfil pode escolher agora.
 */
export function MenuStatus({
  chamado,
  comRotulo = false,
  alinhar = "direita",
  className,
  aoMudar,
}: {
  chamado: Chamado;
  comRotulo?: boolean;
  alinhar?: "direita" | "esquerda";
  className?: string;
  aoMudar?: (c: Chamado) => void;
}) {
  const usuario = useUsuario();
  const { alterarStatus } = useChamados();
  const permitidos = statusPermitidos(chamado, usuario);
  // Posição do menu na tela. Ele é "fixed" para não ser cortado por tabelas com rolagem.
  const [posicao, setPosicao] = useState<{ top: number; left: number } | null>(null);
  const aberto = posicao !== null;

  const escolher = async (status: StatusChamado) => {
    setPosicao(null);
    const atualizado = await alterarStatus(chamado, status);
    if (atualizado) aoMudar?.(atualizado);
  };

  function alternar(botao: HTMLElement) {
    if (aberto) return setPosicao(null);
    const r = botao.getBoundingClientRect();
    const largura = 224;
    const altura = 160;
    const abreParaCima = r.bottom + altura + 8 > window.innerHeight;
    setPosicao({
      top: abreParaCima ? r.top - altura - 4 : r.bottom + 4,
      left: Math.max(8, alinhar === "direita" ? r.right - largura : r.left),
    });
  }

  // Com o menu aberto: 1, 2 e 3 escolhem o status; Esc, rolar ou redimensionar fecha.
  useEffect(() => {
    if (!aberto) return;
    const fechar = () => setPosicao(null);
    function aoTeclar(e: KeyboardEvent) {
      if (e.key === "Escape") fechar();
      const status = ORDEM_STATUS[Number(e.key) - 1];
      if (status && permitidos.includes(status)) {
        e.preventDefault();
        void escolher(status);
      }
    }
    window.addEventListener("keydown", aoTeclar);
    window.addEventListener("scroll", fechar, true);
    window.addEventListener("resize", fechar);
    return () => {
      window.removeEventListener("keydown", aoTeclar);
      window.removeEventListener("scroll", fechar, true);
      window.removeEventListener("resize", fechar);
    };
  });

  const indicador = (
    <>
      <IconeStatus status={chamado.status} />
      {comRotulo && <span>{STATUS[chamado.status].rotulo}</span>}
    </>
  );

  // Sem nada para mudar (cliente, ou chamado de outro técnico): só mostra o status.
  if (permitidos.length === 0) {
    return (
      <div className={className}>
        <span
          title={STATUS[chamado.status].rotulo}
          className={clsx(
            "flex items-center gap-2 text-[13px] text-texto-2",
            comRotulo ? "h-8 px-2" : "p-1.5",
          )}
        >
          {indicador}
        </span>
      </div>
    );
  }

  return (
    <div className={className}>
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          alternar(e.currentTarget);
        }}
        aria-haspopup="listbox"
        aria-expanded={aberto}
        title="Mudar status"
        className={clsx(
          "flex items-center gap-2 rounded-md text-[13px] text-texto-2 transition-colors hover:bg-hover",
          comRotulo ? "h-8 w-full px-2" : "p-1.5",
          aberto && "bg-hover",
        )}
      >
        {indicador}
      </button>

      {posicao && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setPosicao(null);
            }}
          />
          <div
            role="listbox"
            style={posicao}
            className="animate-surgir fixed z-50 w-56 rounded-lg border border-linha bg-elevado p-1 shadow-2xl shadow-sombra"
          >
            <p className="px-2 pt-1 pb-1.5 text-[11px] font-medium text-apagado">Mudar status</p>
            {ORDEM_STATUS.map((s, i) => {
              const atual = chamado.status === s;
              const pode = permitidos.includes(s);
              return (
                <button
                  key={s}
                  role="option"
                  aria-selected={atual}
                  disabled={!pode}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    void escolher(s);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[13px] text-texto-2 enabled:hover:bg-hover enabled:hover:text-texto disabled:cursor-default disabled:opacity-40"
                >
                  <IconeStatus status={s} />
                  <span className="flex-1">{STATUS[s].rotulo}</span>
                  {atual ? <Check className="size-3.5 text-suave" /> : pode && <Tecla>{i + 1}</Tecla>}
                </button>
              );
            })}
            <p className="px-2 pt-1.5 pb-1 text-[11px] leading-snug text-apagado">
              Fluxo: aguardando → em atendimento → resolvido.
            </p>
          </div>
        </>
      )}
    </div>
  );
}

function IconeAcao({ acao }: { acao: Acao }) {
  if (acao.tipo === "assumir") return <Hand className="size-3.5" />;
  if (acao.status === "em_andamento") return <PlayCircle className="size-3.5" />;
  if (acao.status === "resolvido") return <CheckCircle2 className="size-3.5" />;
  return <RotateCcw className="size-3.5" />;
}

/** Botão com o próximo passo do atendimento: Assumir → Resolver → (admin) Reabrir. */
export function BotaoProximoPasso({
  chamado,
  tamanho = "md",
  curto = false,
  className,
  aoMudar,
}: {
  chamado: Chamado;
  tamanho?: "sm" | "md";
  /** Texto curto (Assumir / Resolver / Reabrir): sempre, ou só no celular. */
  curto?: boolean | "celular";
  className?: string;
  aoMudar?: (c: Chamado) => void;
}) {
  const usuario = useUsuario();
  const { alterarStatus, assumir } = useChamados();
  const acao = proximaAcao(chamado, usuario);
  if (!acao) return null;

  return (
    <button
      onClick={async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const atualizado =
          acao.tipo === "assumir" ? await assumir(chamado) : await alterarStatus(chamado, acao.status);
        if (atualizado) aoMudar?.(atualizado);
      }}
      className={clsx(
        classesBotao(acao.tipo === "status" && acao.status === "aberto" ? "secundario" : "primario", tamanho),
        className,
      )}
    >
      <IconeAcao acao={acao} />
      {curto === "celular" ? (
        <>
          <span className="sm:hidden">{acao.curta}</span>
          <span className="max-sm:hidden">{acao.rotulo}</span>
        </>
      ) : curto ? (
        acao.curta
      ) : (
        acao.rotulo
      )}
    </button>
  );
}
