import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { API_URL, COOKIE_SESSAO, mesmaOrigem, respostaApiFora, salvarSessao } from "@/lib/servidor/api";

/**
 * POST /api/auth/senha { senha_atual, nova_senha }: troca a própria senha.
 * A API invalida os tokens antigos e devolve um novo, que substitui o do cookie.
 */
export async function POST(requisicao: NextRequest) {
  if (!mesmaOrigem(requisicao)) {
    return NextResponse.json({ detail: "Origem não permitida" }, { status: 403 });
  }
  const token = requisicao.cookies.get(COOKIE_SESSAO)?.value ?? "";
  let respostaApi: Response;
  try {
    respostaApi = await fetch(`${API_URL}/auth/senha`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: await requisicao.text(),
      cache: "no-store",
    });
  } catch {
    return respostaApiFora();
  }

  const corpo = await respostaApi.json().catch(() => ({}));
  if (!respostaApi.ok) return NextResponse.json(corpo, { status: respostaApi.status });

  const resposta = NextResponse.json({ usuario: corpo.usuario });
  salvarSessao(resposta, requisicao, corpo.access_token, corpo.expira_em_minutos);
  return resposta;
}
