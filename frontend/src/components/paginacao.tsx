import { ChevronLeft, ChevronRight } from "lucide-react";
import { Botao } from "./ui";

/** "21 a 40 de 57 chamados" com botões de anterior e próxima (só quando há mais de uma página). */
export function Paginacao({
  pagina,
  paginas,
  total,
  tamanho,
  aoMudar,
  rotulo,
}: {
  pagina: number;
  paginas: number;
  total: number;
  tamanho: number;
  aoMudar: (pagina: number) => void;
  rotulo: [singular: string, plural: string];
}) {
  const inicio = total === 0 ? 0 : (pagina - 1) * tamanho + 1;
  const fim = Math.min(pagina * tamanho, total);
  return (
    <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 px-5 py-3">
      <p className="text-suave tabular-nums">
        {paginas > 1 ? `${inicio} a ${fim} de ${total} ${rotulo[1]}` : `${total} ${rotulo[total === 1 ? 0 : 1]}`}
      </p>
      {paginas > 1 && (
        <div className="flex items-center gap-2">
          <Botao variante="secundario" tamanho="sm" onClick={() => aoMudar(pagina - 1)} disabled={pagina <= 1}>
            <ChevronLeft className="size-4" aria-hidden />
            Anterior
          </Botao>
          <Botao variante="secundario" tamanho="sm" onClick={() => aoMudar(pagina + 1)} disabled={pagina >= paginas}>
            Próxima
            <ChevronRight className="size-4" aria-hidden />
          </Botao>
        </div>
      )}
    </div>
  );
}
