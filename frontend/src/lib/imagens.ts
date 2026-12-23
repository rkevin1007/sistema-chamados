const LADO_MAXIMO = 1600; // o mesmo da API (app/services/fotos.py)

/** Reduz a foto no próprio aparelho: envia rápido mesmo com o sinal fraco na casa do cliente. */
export async function reduzirFoto(arquivo: File): Promise<Blob> {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
  const quadro = document.createElement("canvas");
  quadro.width = Math.round(imagem.width * escala);
  quadro.height = Math.round(imagem.height * escala);
  const pincel = quadro.getContext("2d")!;
  pincel.fillStyle = "#fff"; // o JPEG não tem transparência
  pincel.fillRect(0, 0, quadro.width, quadro.height);
  pincel.drawImage(imagem, 0, 0, quadro.width, quadro.height);
  imagem.close();
  return paraArquivo(quadro, "image/jpeg", 0.85);
}

export function paraArquivo(quadro: HTMLCanvasElement, tipo: string, qualidade?: number) {
  return new Promise<Blob>((resolver, recusar) =>
    quadro.toBlob((b) => (b ? resolver(b) : recusar(new Error("imagem vazia"))), tipo, qualidade),
  );
}
