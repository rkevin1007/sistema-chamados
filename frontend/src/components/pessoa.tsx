import clsx from "clsx";
import type { UsuarioResumo } from "@/lib/api";
import { iniciais, PERFIS } from "@/lib/perfil";

/** Quadradinho com as iniciais, na cor do perfil. */
export function Avatar({
  usuario,
  tamanho = "md",
  className,
}: {
  usuario: Pick<UsuarioResumo, "nome" | "perfil">;
  tamanho?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  return (
    <span
      title={usuario.nome}
      className={clsx(
        "flex shrink-0 items-center justify-center rounded-md bg-gradient-to-br font-semibold text-white",
        PERFIS[usuario.perfil].cor,
        tamanho === "xs" && "size-4 text-[7px]",
        tamanho === "sm" && "size-5 text-[9px]",
        tamanho === "md" && "size-6 text-[10px]",
        tamanho === "lg" && "size-9 text-xs",
        className,
      )}
    >
      {iniciais(usuario.nome)}
    </span>
  );
}

/** Avatar + nome, ou "Sem técnico" quando ninguém assumiu ainda. */
export function Pessoa({
  usuario,
  vazio = "Sem técnico",
  className,
}: {
  usuario: UsuarioResumo | null;
  vazio?: string;
  className?: string;
}) {
  if (!usuario) return <span className={clsx("text-apagado", className)}>{vazio}</span>;
  return (
    <span className={clsx("inline-flex min-w-0 items-center gap-1.5", className)}>
      <Avatar usuario={usuario} tamanho="sm" />
      <span className="truncate">{usuario.nome}</span>
    </span>
  );
}
