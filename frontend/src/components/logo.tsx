import clsx from "clsx";

/** Marca: o sinal de Wi-Fi. Sempre usada sobre o azul. */
export function Logo({ grande = false }: { grande?: boolean }) {
  return (
    <span className="flex items-center gap-2.5 text-white">
      <svg viewBox="0 0 24 24" className={grande ? "size-8" : "size-6"} fill="none" aria-hidden>
        <path d="M2.5 9.5a13.5 13.5 0 0 1 19 0" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M6.6 14a7.6 7.6 0 0 1 10.8 0" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="12" cy="18.8" r="2.1" fill="currentColor" />
      </svg>
      <span className={clsx("font-bold tracking-tight whitespace-nowrap", grande ? "text-xl" : "text-[1.0625rem]")}>
        Central de Chamados
      </span>
    </span>
  );
}
