import { NextResponse } from "next/server";
import { apagarSessao } from "@/lib/servidor/api";

/** POST /api/auth/logout: apaga o cookie da sessão. */
export async function POST() {
  const resposta = NextResponse.json({ ok: true });
  apagarSessao(resposta);
  return resposta;
}
