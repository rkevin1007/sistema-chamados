import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { API_URL, apagarSessao, COOKIE_SESSAO, respostaApiFora } from "@/lib/servidor/api";

/**
 * Repassa /api/* para a API FastAPI, colocando o token do cookie no cabeçalho
 * Authorization. Assim o navegador nunca vê o token, e a API não precisa de CORS.
 */
async function repassar(
  requisicao: NextRequest,
  { params }: { params: Promise<{ caminho: string[] }> },
) {
  // Ações que mudam dados só são aceitas quando vêm desta mesma origem (defesa extra contra CSRF).
  const origem = requisicao.headers.get("origin");
  if (requisicao.method !== "GET" && origem && new URL(origem).host !== requisicao.nextUrl.host) {
    return NextResponse.json({ detail: "Origem não permitida" }, { status: 403 });
  }

  const { caminho } = await params;
  const destino = `${API_URL}/${caminho.map(encodeURIComponent).join("/")}${requisicao.nextUrl.search}`;

  const cabecalhos = new Headers({ Accept: "application/json" });
  const tipo = requisicao.headers.get("content-type");
  if (tipo) cabecalhos.set("Content-Type", tipo);
  const token = requisicao.cookies.get(COOKIE_SESSAO)?.value;
  if (token) cabecalhos.set("Authorization", `Bearer ${token}`);

  let respostaApi: Response;
  try {
    respostaApi = await fetch(destino, {
      method: requisicao.method,
      headers: cabecalhos,
      body: ["GET", "HEAD"].includes(requisicao.method) ? undefined : await requisicao.text(),
      cache: "no-store",
    });
  } catch {
    return respostaApiFora();
  }

  const resposta = new NextResponse(respostaApi.body, {
    status: respostaApi.status,
    headers: { "Content-Type": respostaApi.headers.get("content-type") ?? "application/json" },
  });
  // Token vencido ou usuário desativado: limpa o cookie para o front voltar ao login.
  if (respostaApi.status === 401) apagarSessao(resposta);
  return resposta;
}

export { repassar as DELETE, repassar as GET, repassar as PATCH, repassar as POST, repassar as PUT };
