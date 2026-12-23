import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/**
 * Proteção das páginas por perfil (checagem "otimista": só lê o cookie).
 * Isto melhora a experiência (redireciona antes de a página carregar), mas a
 * segurança de verdade está na API, que valida o token e o perfil em cada rota.
 */

type Perfil = "cliente" | "tecnico" | "admin";

const INICIO: Record<Perfil, string> = { cliente: "/cliente", tecnico: "/tecnico", admin: "/admin" };

const ACESSO: [prefixo: string, perfis: Perfil[]][] = [
  ["/cliente", ["cliente"]],
  ["/tecnico", ["tecnico", "admin"]],
  ["/admin", ["admin"]],
  ["/chamados", ["cliente", "tecnico", "admin"]],
  ["/conta", ["cliente", "tecnico", "admin"]],
];

const PUBLICAS = ["/", "/cadastro"];

/** Lê o perfil e a validade de dentro do JWT, sem validar a assinatura (quem valida é a API). */
function lerSessao(token: string | undefined): { perfil: Perfil } | null {
  try {
    const parte = token?.split(".")[1];
    if (!parte) return null;
    const dados = JSON.parse(atob(parte.replace(/-/g, "+").replace(/_/g, "/")));
    if (typeof dados.exp !== "number" || dados.exp * 1000 < Date.now()) return null;
    return dados.perfil in INICIO ? { perfil: dados.perfil } : null;
  } catch {
    return null;
  }
}

export function proxy(requisicao: NextRequest) {
  const caminho = requisicao.nextUrl.pathname;
  const sessao = lerSessao(requisicao.cookies.get("sessao")?.value);

  // Já logado: login e cadastro levam direto para o início do perfil.
  if (PUBLICAS.includes(caminho)) {
    return sessao
      ? NextResponse.redirect(new URL(INICIO[sessao.perfil], requisicao.url))
      : NextResponse.next();
  }

  const regra = ACESSO.find(([prefixo]) => caminho === prefixo || caminho.startsWith(`${prefixo}/`));
  if (!regra) return NextResponse.next();

  if (!sessao) {
    const login = new URL("/", requisicao.url);
    login.searchParams.set("proximo", caminho);
    return NextResponse.redirect(login);
  }
  if (!regra[1].includes(sessao.perfil)) {
    return NextResponse.redirect(new URL(INICIO[sessao.perfil], requisicao.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/cadastro", "/cliente/:path*", "/tecnico/:path*", "/admin/:path*", "/chamados/:path*", "/conta"],
};
