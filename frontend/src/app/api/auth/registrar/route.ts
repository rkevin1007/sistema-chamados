import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { API_URL, entrarNaApi, respostaApiFora } from "@/lib/servidor/api";

/** POST /api/auth/registrar { nome, email, senha }: cria a conta de cliente e já entra. */
export async function POST(requisicao: NextRequest) {
  const dados = await requisicao.json().catch(() => null);

  let respostaApi: Response;
  try {
    respostaApi = await fetch(`${API_URL}/auth/registrar`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(dados ?? {}),
      cache: "no-store",
    });
  } catch {
    return respostaApiFora();
  }

  if (!respostaApi.ok) {
    const corpo = await respostaApi.json().catch(() => ({}));
    return NextResponse.json(corpo, { status: respostaApi.status });
  }
  return entrarNaApi(requisicao, dados.email, dados.senha);
}
