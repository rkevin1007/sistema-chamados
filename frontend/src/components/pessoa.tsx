import clsx from "clsx";
import type { UsuarioResumo } from "@/lib/api";
import { iniciais } from "@/lib/perfil";

/** Círculo com as iniciais. O nome sempre aparece escrito ao lado. */
export function Avatar({
  nome,
  tamanho = "md",
  className,
}: {
  nome: string;
  tamanho?: "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      className={clsx(
        "flex shrink-0 items-center justify-center rounded-full font-bold",
        tamanho === "sm" && "size-6 text-[0.625rem]",
        tamanho === "md" && "size-8 text-[0.75rem]",
        tamanho === "lg" && "size-10 text-nota",
        className ?? "bg-tinta text-ligacao",
      )}
    >
      {iniciais(nome)}
    </span>
  );
}

/** Avatar + nome, ou "Sem técnico" quando ninguém assumiu ainda. */
export function Pessoa({
  usuario,
  vazio = "Sem técnico",
  tamanho = "sm",
  className,
}: {
  usuario: UsuarioResumo | null;
  vazio?: string;
  tamanho?: "sm" | "md";
  className?: string;
}) {
  if (!usuario) return <span className={clsx("text-suave", className)}>{vazio}</span>;
  return (
    <span className={clsx("inline-flex min-w-0 items-center gap-2", className)}>
      <Avatar nome={usuario.nome} tamanho={tamanho} />
      <span className="truncate">{usuario.nome}</span>
    </span>
  );
}
