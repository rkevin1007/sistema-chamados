import clsx from "clsx";

/** Marca: um "sinal" de Wi-Fi estilizado dentro de um quadrado com gradiente. */
export function Logo({ grande = false }: { grande?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <span
        className={clsx(
          "flex items-center justify-center rounded-md bg-gradient-to-br from-[#8d8cff] to-destaque-forte shadow-[0_0_20px] shadow-destaque/30",
          grande ? "size-8" : "size-6",
        )}
      >
        <svg viewBox="0 0 16 16" className={grande ? "size-4.5" : "size-3.5"} fill="none">
          <path d="M2 6.5a8.5 8.5 0 0 1 12 0" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M4.6 9.2a4.8 4.8 0 0 1 6.8 0" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="8" cy="12" r="1.3" fill="white" />
        </svg>
      </span>
      <span className={clsx("font-semibold tracking-tight text-texto", grande ? "text-base" : "text-[13px]")}>
        Central de Chamados
      </span>
    </div>
  );
}
