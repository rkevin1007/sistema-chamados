"use client";

import clsx from "clsx";
import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import { classeCampo } from "./ui";

/** Campo de senha com rótulo e um botão (olho) para mostrar ou esconder o que foi digitado. */
export function CampoSenha({
  rotulo,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "id" | "className"> & { rotulo: string }) {
  const id = useId();
  const [visivel, setVisivel] = useState(false);
  const Icone = visivel ? EyeOff : Eye;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {rotulo}
      </label>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={visivel ? "text" : "password"}
          // O Edge tem um olho próprio: esconde para não aparecerem dois.
          className={clsx(classeCampo, "pr-12 [&::-ms-reveal]:hidden")}
        />
        <button
          type="button" // sem isto, o clique enviaria o formulário
          onClick={() => setVisivel((v) => !v)}
          aria-label={visivel ? "Esconder senha" : "Mostrar senha"}
          title={visivel ? "Esconder senha" : "Mostrar senha"}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-suave hover:text-texto"
        >
          <Icone className="size-5" />
        </button>
      </div>
    </div>
  );
}
