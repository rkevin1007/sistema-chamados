import { expect } from "@playwright/test";
import { abrirChamado, chamar, clienteNovo, CONTAS, entrar, test } from "./base";

test("o cliente dá uma nota, avisa que o problema voltou e o técnico retoma", async ({ browser }) => {
  const { pagina: cliente } = await clienteNovo(browser);
  const chamado = await abrirChamado(cliente);
  const url = `/chamados/${chamado.id}`;
  const tecnico = await entrar(browser, CONTAS.tecnico);
  await chamar(tecnico, `${url}/assumir`);
  await chamar(tecnico, `${url}/status`, { status: "resolvido" }, "PATCH");

  // A partir da lista de resolvidos, que convida a dar a nota.
  await cliente.goto("/cliente/resolvidos");
  await expect(cliente.getByText("Dar nota")).toBeVisible();
  await cliente.getByRole("link", { name: chamado.titulo }).click();
  await cliente.getByTitle("Bom", { exact: true }).click();
  await cliente.getByLabel(/Quer contar mais/).fill("Rápido e educado.");
  await cliente.getByRole("button", { name: "Enviar nota" }).click();
  await expect(cliente.getByRole("img", { name: "Nota 4 de 5" })).toBeVisible();

  await tecnico.goto(url);
  await expect(tecnico.getByRole("img", { name: "Nota 4 de 5" })).toBeVisible();
  await expect(tecnico.getByText("Rápido e educado.")).toBeVisible();

  await cliente.getByRole("button", { name: "O problema voltou" }).click();
  await cliente.getByLabel("O que está acontecendo?").fill("Caiu de novo hoje cedo.");
  await cliente.getByRole("button", { name: "Reabrir chamado" }).click();
  await expect(cliente.getByText("Seu chamado foi reaberto")).toBeVisible();
  await expect(cliente.getByRole("log")).toContainText("O problema voltou. Caiu de novo hoje cedo.", { timeout: 3_000 });
  await expect(cliente.getByRole("button", { name: "O problema voltou" })).toHaveCount(0);

  // O chamado volta para o mesmo técnico, com o motivo na conversa.
  await tecnico.goto(url);
  await expect(tecnico.getByRole("log")).toContainText("O problema voltou. Caiu de novo hoje cedo.");
  await tecnico.getByRole("button", { name: "Iniciar atendimento" }).click();
  await expect(tecnico.getByPlaceholder("Escreva sua mensagem")).toBeVisible();
});
