import { ChevronLeft, ChevronRight } from "lucide-react";
import { Botao } from "./ui";

/** "21–40 de 57" com botões de anterior e próxima. */
export function Paginacao({
  pagina,
  paginas,
  total,
  tamanho,
  aoMudar,
  rotulo = "itens",
}: {
  pagina: number;
  paginas: number;
  total: number;
  tamanho: number;
  aoMudar: (pagina: number) => void;
  rotulo?: string;
}) {
  const inicio = total === 0 ? 0 : (pagina - 1) * tamanho + 1;
  const fim = Math.min(pagina * tamanho, total);
  return (
    <div className="flex items-center gap-3 px-4 py-3 text-xs text-apagado sm:px-6">
      <span className="tabular-nums">
        {inicio}–{fim} de {total} {rotulo}
      </span>
      <div className="ml-auto flex items-center gap-1">
        <Botao
          variante="fantasma"
          tamanho="sm"
          onClick={() => aoMudar(pagina - 1)}
          disabled={pagina <= 1}
          aria-label="Página anterior"
        >
          <ChevronLeft className="size-3.5" />
        </Botao>
        <span className="px-1 tabular-nums">
          {pagina} / {Math.max(paginas, 1)}
        </span>
        <Botao
          variante="fantasma"
          tamanho="sm"
          onClick={() => aoMudar(pagina + 1)}
          disabled={pagina >= paginas}
          aria-label="Próxima página"
        >
          <ChevronRight className="size-3.5" />
        </Botao>
      </div>
    </div>
  );
}
