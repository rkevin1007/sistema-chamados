import { expect, test } from "@playwright/test";
import { campo, clienteNovo, CONTAS, entrar } from "./base";

test("do pedido à solução: cliente abre, técnico assume, os dois conversam e o chamado termina", async ({ browser }) => {
  const { pagina: cliente } = await clienteNovo(browser);
  const tecnico = await entrar(browser, CONTAS.tecnico);
  const titulo = `Wi-Fi some no quarto ${Date.now()}`;

  await cliente.goto("/cliente/novo");
  await cliente.getByRole("link", { name: /A internet está lenta/ }).click();
  await campo(cliente, "Resumo").fill(titulo);
  await cliente.getByRole("button", { name: "Abrir chamado" }).click();
  await expect(cliente.getByText("Conte um pouco mais, com pelo menos 10 letras.")).toBeVisible();
  await campo(cliente, "Conte os detalhes").fill("O sinal cai quando fecho a porta do quarto.");
  await cliente.getByRole("button", { name: "Abrir chamado" }).click();
  await expect(cliente).toHaveURL(/\/chamados\/\d+$/);
  await expect(cliente.getByRole("heading", { name: titulo })).toBeVisible();
  // Enquanto ninguém assume, ainda não dá para escrever.
  await expect(cliente.getByPlaceholder("Escreva sua mensagem")).toHaveCount(0);

  await tecnico.goto("/tecnico");
  await tecnico.getByRole("button", { name: `Assumir: ${titulo}` }).click();
  await tecnico.goto("/tecnico/atendimentos");
  await tecnico.getByRole("link", { name: titulo }).click();
  await tecnico.getByPlaceholder("Escreva sua mensagem").fill("Oi! O roteador fica em qual cômodo?");
  await tecnico.keyboard.press("Enter");

  // Sem recarregar: ao voltar para a aba, a tela percebe sozinha que o atendimento começou.
  await cliente.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(cliente.getByRole("log")).toContainText("O roteador fica em qual cômodo?");
  await cliente.getByPlaceholder("Escreva sua mensagem").fill("Na sala.");
  await cliente.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(tecnico.getByRole("log")).toContainText("Na sala.");

  await tecnico.getByRole("button", { name: "Marcar como resolvido" }).click();
  await tecnico.getByRole("button", { name: "Sim, resolvido" }).click();
  await expect(tecnico.getByPlaceholder("Escreva sua mensagem")).toHaveCount(0);

  await cliente.goto("/cliente/resolvidos");
  await expect(cliente.getByRole("link", { name: titulo })).toBeVisible();
});

test("texto digitado aparece como texto, nunca como código", async ({ browser }) => {
  const { pagina: cliente } = await clienteNovo(browser);
  const titulo = `<img src=x onerror="document.title='invadido'"> ${Date.now()}`;
  await cliente.goto("/cliente/novo?tipo=outro");
  await campo(cliente, "Resumo").fill(titulo);
  await campo(cliente, "Conte os detalhes").fill("<script>document.title='invadido'</script>");
  await cliente.getByRole("button", { name: "Abrir chamado" }).click();
  await expect(cliente.getByRole("heading", { name: titulo })).toBeVisible();
  expect(await cliente.title()).not.toContain("invadido");
});
