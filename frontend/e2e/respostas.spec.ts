import { expect } from "@playwright/test";
import { abrirChamado, chamar, clienteNovo, CONTAS, entrar, test } from "./base";

test("o admin cria uma resposta pronta e o técnico usa na conversa", async ({ browser }) => {
  const titulo = `Boas-vindas ${Date.now()}`;
  const admin = await entrar(browser, CONTAS.admin);
  await admin.goto("/admin/respostas");
  await admin.getByRole("button", { name: "Nova resposta" }).click();
  await admin.getByLabel("Título").fill(titulo);
  await admin.getByLabel("Texto", { exact: true }).fill("Oi, {cliente}! Sou {tecnico}.");
  await expect(admin.getByText("Oi, Maria! Sou Carlos.")).toBeVisible(); // a prévia
  await admin.getByRole("button", { name: "Salvar" }).click();
  await expect(admin.getByRole("heading", { name: titulo })).toBeVisible();

  const { pagina: cliente } = await clienteNovo(browser);
  const { id } = await abrirChamado(cliente);
  const tecnico = await entrar(browser, CONTAS.tecnico);
  await chamar(tecnico, `/chamados/${id}/assumir`);
  await tecnico.goto(`/chamados/${id}`);
  await tecnico.getByRole("button", { name: "Respostas prontas" }).click();
  await tecnico.getByRole("button", { name: titulo }).click();

  // Preenche o campo com os nomes certos, sem enviar, e o cursor já fica nele.
  const campo = tecnico.getByPlaceholder("Escreva sua mensagem");
  await expect(campo).toHaveValue("Oi, Paula! Sou Carlos.");
  await expect(campo).toBeFocused();
  await campo.press("Enter");
  await expect(tecnico.getByRole("log")).toContainText("Oi, Paula! Sou Carlos.");

  await cliente.goto(`/chamados/${id}`);
  await expect(cliente.getByRole("log")).toContainText("Oi, Paula! Sou Carlos.");
  await expect(cliente.getByRole("button", { name: "Respostas prontas" })).toHaveCount(0);

  await admin.getByRole("button", { name: `Excluir ${titulo}` }).click();
  await admin.getByRole("button", { name: "Excluir", exact: true }).click();
  await expect(admin.getByRole("heading", { name: titulo })).toHaveCount(0);
});
