"use client";

import clsx from "clsx";
import { Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";

/** Campo de senha com rótulo e um botão (olho) para mostrar ou esconder o que foi digitado. */
export function CampoSenha({
  rotulo,
  className,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "id"> & { rotulo: string }) {
  const id = useId();
  const [visivel, setVisivel] = useState(false);
  const Icone = visivel ? EyeOff : Eye;

  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs text-suave">
        {rotulo}
      </label>
      <div className="relative">
        <input
          {...props}
          id={id}
          type={visivel ? "text" : "password"}
          // O Edge tem um olho próprio: esconde para não aparecerem dois.
          className={clsx(className, "pr-10 [&::-ms-reveal]:hidden")}
        />
        <button
          type="button" // sem isto, o clique enviaria o formulário
          onClick={() => setVisivel((v) => !v)}
          aria-label={visivel ? "Esconder senha" : "Mostrar senha"}
          title={visivel ? "Esconder senha" : "Mostrar senha"}
          className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-apagado hover:text-texto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-destaque"
        >
          <Icone className="size-4" />
        </button>
      </div>
    </div>
  );
}
