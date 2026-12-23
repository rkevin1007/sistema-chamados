"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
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
      setTimeout(() => fechar(id), toast.acao ? 8000 : 5000);
    },
    [fechar],
  );

  return (
    <ToastContext.Provider value={notificar}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 max-lg:pb-24 baixa:pb-15"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="aviso pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-xl bg-texto py-3 pr-2 pl-4 text-folha shadow-[0_16px_40px_-8px_var(--sombra)]"
          >
            {t.tipo === "sucesso" ? (
              <CircleCheck className="size-5 shrink-0" aria-hidden />
            ) : (
              <CircleAlert className="size-5 shrink-0" aria-hidden />
            )}
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{t.titulo}</p>
              {t.descricao && <p className="text-nota opacity-80">{t.descricao}</p>}
            </div>
            {t.acao && (
              <button
                onClick={() => {
                  t.acao?.aoClicar();
                  fechar(t.id);
                }}
                className="h-10 rounded-lg px-3 font-semibold underline underline-offset-4 hover:bg-folha/15"
              >
                {t.acao.rotulo}
              </button>
            )}
            <button
              onClick={() => fechar(t.id)}
              className="flex size-10 shrink-0 items-center justify-center rounded-lg hover:bg-folha/15"
              aria-label="Fechar aviso"
            >
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
