import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { API_URL, apagarSessao, COOKIE_SESSAO, mesmaOrigem, respostaApiFora } from "@/lib/servidor/api";

const CORPO_MAXIMO = 13 * 1024 * 1024; // o mesmo da API (app/main.py)

/**
 * Repassa /api/* para a API FastAPI, colocando o token do cookie no cabeçalho
 * Authorization. Assim o navegador nunca vê o token, e a API não precisa de CORS.
 */
async function repassar(
  requisicao: NextRequest,
  { params }: { params: Promise<{ caminho: string[] }> },
) {
  // Ações que mudam dados só são aceitas quando vêm desta mesma origem (defesa extra contra CSRF).
  if (requisicao.method !== "GET" && !mesmaOrigem(requisicao)) {
    return NextResponse.json({ detail: "Origem não permitida" }, { status: 403 });
  }

  // O limite de verdade está na API; aqui evita carregar um arquivo enorme na memória à toa.
  if (Number(requisicao.headers.get("content-length") ?? 0) > CORPO_MAXIMO) {
    return NextResponse.json({ detail: "O arquivo é grande demais" }, { status: 413 });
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
      body: ["GET", "HEAD"].includes(requisicao.method) ? undefined : await requisicao.arrayBuffer(), // bytes: serve para JSON e para fotos
      cache: "no-store",
    });
  } catch {
    return respostaApiFora();
  }

  const resposta = new NextResponse(respostaApi.body, {
    status: respostaApi.status,
    headers: {
      "Content-Type": respostaApi.headers.get("content-type") ?? "application/json",
      "Cache-Control": respostaApi.headers.get("cache-control") ?? "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
  // Token vencido ou usuário desativado: limpa o cookie para o front voltar ao login.
  if (respostaApi.status === 401) apagarSessao(resposta);
  return resposta;
}

export { repassar as DELETE, repassar as GET, repassar as PATCH, repassar as POST, repassar as PUT };
