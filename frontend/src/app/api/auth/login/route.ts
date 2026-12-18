import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { entrarNaApi } from "@/lib/servidor/api";

/** POST /api/auth/login { email, senha }: faz login na API e guarda o token num cookie httpOnly. */
export async function POST(requisicao: NextRequest) {
  const dados = await requisicao.json().catch(() => null);
  if (!dados?.email || !dados?.senha) {
    return NextResponse.json({ detail: "Informe email e senha" }, { status: 422 });
  }
  return entrarNaApi(requisicao, String(dados.email), String(dados.senha));
}
