import { expect } from "@playwright/test";
import { abrirChamado, chamar, clienteNovo, CONTAS, entrar, test } from "./base";

// Roda só no projeto "celular" (tela de um Pixel 7).

const TELAS = {
  cliente: ["/cliente", "/cliente/novo", "/cliente/novo?tipo=sem_internet", "/cliente/resolvidos", "/conta"],
  tecnico: ["/tecnico", "/tecnico/atendimentos", "/tecnico/visitas", "/tecnico/equipe", "/tecnico/resolvidos", "/chamados/8", "/chamados/8/ordem", "/chamados/7/ordem/1"],
  admin: ["/admin", "/admin/chamados", "/admin/usuarios", "/admin/respostas", "/chamados/1"],
};

for (const [perfil, telas] of Object.entries(TELAS)) {
  test(`${perfil}: nenhuma tela passa da largura do celular`, async ({ browser }) => {
    const pagina = await entrar(browser, CONTAS[perfil as keyof typeof TELAS]);
    const erros: string[] = [];
    pagina.on("pageerror", (e) => erros.push(e.message));
    for (const tela of telas) {
      await pagina.goto(tela);
      await expect(pagina.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
      const sobra = await pagina.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(sobra, tela).toBeLessThanOrEqual(0);
    }
    expect(erros).toEqual([]);
  });
}

test("cliente responde ao técnico pelo celular", async ({ browser }) => {
  const { pagina: cliente } = await clienteNovo(browser);
  const chamado = await abrirChamado(cliente);
  const tecnico = await entrar(browser, CONTAS.tecnico);
  await chamar(tecnico, `/chamados/${chamado.id}/assumir`);
  await chamar(tecnico, `/chamados/${chamado.id}/mensagens`, { texto: "Qual luz está acesa?" });

  await cliente.goto("/cliente");
  await cliente.getByRole("link", { name: chamado.titulo }).tap();
  await expect(cliente.getByRole("log")).toContainText("Qual luz está acesa?");
  await cliente.getByPlaceholder("Escreva sua mensagem").fill("Só a primeira.");
  await cliente.getByRole("button", { name: "Enviar", exact: true }).tap();
  await expect(cliente.getByRole("log")).toContainText("Só a primeira.");
});
