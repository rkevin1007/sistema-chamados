import { expect, test } from "@playwright/test";
import { abrirChamado, clienteNovo, CONTAS, entrar } from "./base";

// O seed tem um chamado de prioridade média aberto há 26 horas: passou do prazo de 24.
const VENCIDO = "Internet cai toda noite";

test("o admin vê o que passou do prazo e abre a lista a partir do painel", async ({ browser }) => {
  const admin = await entrar(browser, CONTAS.admin);
  await admin.goto("/admin");
  await expect(admin.getByRole("heading", { level: 1 })).toContainText("do prazo");
  await admin.getByRole("link", { name: /^Fora do prazo/ }).click();
  await expect(admin.getByRole("button", { name: "Fora do prazo" })).toHaveAttribute("aria-pressed", "true");
  const linha = admin.getByRole("row").filter({ hasText: VENCIDO });
  await expect(linha).toContainText(/venceu há \d+ horas/);
});

test("o prazo aparece para a equipe, mas não para o cliente", async ({ browser }) => {
  const { pagina: cliente } = await clienteNovo(browser);
  const chamado = await abrirChamado(cliente); // prioridade alta: 4 horas
  const tecnico = await entrar(browser, CONTAS.tecnico);
  await tecnico.goto(`/chamados/${chamado.id}`);
  await expect(tecnico.getByText("vence em 4 horas")).toBeVisible();

  await cliente.goto(`/chamados/${chamado.id}`);
  await expect(cliente.getByRole("heading", { name: "Histórico" })).toBeVisible();
  await expect(cliente.getByText("Prazo", { exact: true })).toHaveCount(0);

  await tecnico.goto("/tecnico/atendimentos");
  await expect(tecnico.getByRole("listitem").filter({ hasText: VENCIDO })).toContainText("venceu há");
});
