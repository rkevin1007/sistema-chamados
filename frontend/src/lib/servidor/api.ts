import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

// Código que só roda no servidor do Next (nunca vai para o navegador).

/** Endereço da API FastAPI. Lido em tempo de execução, então funciona igual no Docker. */
export const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000";

/** Cookie com o token JWT. httpOnly: o JavaScript do navegador não consegue ler. */
export const COOKIE_SESSAO = "sessao";

export function respostaApiFora() {
  return NextResponse.json(
    { detail: "Não foi possível conectar à API. Verifique se ela está rodando." },
    { status: 503 },
  );
}

/**
 * A requisição veio de uma página deste mesmo site? Compara com o cabeçalho Host
 * (o endereço que o navegador usou), porque dentro do Docker o Next só conhece o
 * endereço interno (0.0.0.0). Sem Origin não é navegador (ex.: curl): deixa passar.
 */
export function mesmaOrigem(requisicao: NextRequest) {
  const origem = requisicao.headers.get("origin");
  if (!origem) return true;
  return URL.canParse(origem) && new URL(origem).host === requisicao.headers.get("host");
}

/** Grava o token no cookie da resposta. */
export function salvarSessao(
  resposta: NextResponse,
  requisicao: NextRequest,
  token: string,
  expiraEmMinutos: number,
) {
  resposta.cookies.set({
    name: COOKIE_SESSAO,
    value: token,
    httpOnly: true, // invisível para o JavaScript da página (protege contra XSS)
    sameSite: "lax", // não é enviado por formulários de outros sites (protege contra CSRF)
    secure: requisicao.nextUrl.protocol === "https:",
    path: "/",
    maxAge: expiraEmMinutos * 60,
  });
}

export function apagarSessao(resposta: NextResponse) {
  resposta.cookies.set({ name: COOKIE_SESSAO, value: "", path: "/", maxAge: 0 });
}

/** Faz login na API (formulário OAuth2) e devolve a resposta já com o cookie. */
export async function entrarNaApi(requisicao: NextRequest, email: string, senha: string) {
  let respostaApi: Response;
  try {
    respostaApi = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ username: email, password: senha }),
      cache: "no-store",
    });
  } catch {
    return respostaApiFora();
  }

  const corpo = await respostaApi.json().catch(() => ({}));
  if (!respostaApi.ok) {
    return NextResponse.json(corpo, { status: respostaApi.status });
  }

  // O token fica só no cookie: o navegador recebe apenas os dados do usuário.
  const resposta = NextResponse.json({ usuario: corpo.usuario });
  salvarSessao(resposta, requisicao, corpo.access_token, corpo.expira_em_minutos);
  return resposta;
}
