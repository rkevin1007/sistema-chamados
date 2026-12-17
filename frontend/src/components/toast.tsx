"use client";

import { CheckCircle2, X, XCircle } from "lucide-react";
import { createContext, useCallback, useContext, useState } from "react";

type Toast = {
  id: number;
  tipo: "sucesso" | "erro";
  titulo: string;
  descricao?: string;
  acao?: { rotulo: string; aoClicar: () => void };
};

type Notificar = (toast: Omit<Toast, "id">) => void;

const ToastContext = createContext<Notificar>(() => {});

export function useToast() {
  return useContext(ToastContext);
}

let proximoId = 1;

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const fechar = useCallback((id: number) => {
    setToasts((lista) => lista.filter((t) => t.id !== id));
  }, []);

  const notificar = useCallback<Notificar>(
    (toast) => {
      const id = proximoId++;
      setToasts((lista) => [...lista.slice(-2), { ...toast, id }]);
      setTimeout(() => fechar(id), toast.acao ? 6000 : 4000);
    },
    [fechar],
  );

  return (
    <ToastContext.Provider value={notificar}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:p-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="animate-entrar pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-lg border border-linha bg-elevado/95 py-2.5 pr-2 pl-3.5 shadow-2xl shadow-sombra backdrop-blur"
          >
            {t.tipo === "sucesso" ? (
              <CheckCircle2 className="size-4 shrink-0 text-sucesso" />
            ) : (
              <XCircle className="size-4 shrink-0 text-perigo" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium text-texto">{t.titulo}</p>
              {t.descricao && <p className="text-xs text-suave">{t.descricao}</p>}
            </div>
            {t.acao && (
              <button
                onClick={() => {
                  t.acao?.aoClicar();
                  fechar(t.id);
                }}
                className="rounded-md px-2 py-1 text-xs font-medium text-destaque hover:bg-hover"
              >
                {t.acao.rotulo}
              </button>
            )}
            <button
              onClick={() => fechar(t.id)}
              className="rounded-md p-1 text-apagado hover:bg-hover hover:text-texto"
              aria-label="Fechar aviso"
            >
              <X className="size-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
