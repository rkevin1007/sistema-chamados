import { expect, test } from "@playwright/test";
import { abrirChamado, chamar, clienteNovo, CONTAS, entrar } from "./base";

test("técnico propõe a visita, cliente pede outra data, confirma e ela entra na agenda", async ({ browser }) => {
  const { pagina: cliente } = await clienteNovo(browser);
  const chamado = await abrirChamado(cliente);
  const tecnico = await entrar(browser, CONTAS.tecnico);
  await chamar(tecnico, `/chamados/${chamado.id}/assumir`);

  await tecnico.goto(`/chamados/${chamado.id}`);
  await tecnico.getByRole("button", { name: "Propor visita" }).click();
  await tecnico.getByText("Tarde", { exact: true }).click();
  await tecnico.getByRole("button", { name: "Enviar proposta" }).click();
  await expect(tecnico.getByRole("region", { name: "Visita" })).toContainText("Esperando o cliente confirmar");
  await expect(tecnico.getByRole("log")).toContainText("à tarde. Você confirma?");

  // Para o cliente, é a vez dele: o cartão fica no grupo certo.
  await cliente.goto("/cliente");
  await expect(cliente.getByRole("heading", { name: /Confirme a visita/ })).toBeVisible();
  await cliente.getByRole("link", { name: chamado.titulo }).click();
  await cliente.getByRole("button", { name: "Pedir outra data" }).click();
  await cliente.getByLabel("Quando fica melhor para você?").fill("De manhã é melhor para mim.");
  await cliente.getByRole("dialog").getByRole("button", { name: "Pedir outra data" }).click();
  await expect(cliente.getByRole("log")).toContainText("De manhã é melhor para mim.");

  // A tela do técnico se atualiza sozinha; uma nova proposta é feita.
  await tecnico.reload();
  await tecnico.getByRole("button", { name: "Propor visita" }).click();
  await tecnico.getByRole("button", { name: "Enviar proposta" }).click();
  await expect(tecnico.getByRole("region", { name: "Visita" })).toContainText("Manhã");

  await cliente.reload();
  await cliente.getByRole("button", { name: "Confirmar visita" }).click();
  await cliente.getByLabel("Endereço da visita").fill("Rua das Flores, 120, Centro");
  await cliente.getByRole("dialog").getByRole("button", { name: "Confirmar visita" }).click();
  await expect(cliente.getByRole("region", { name: "Visita" })).toContainText("Visita marcada");

  await tecnico.goto("/tecnico/visitas");
  const cartao = tecnico.getByRole("listitem").filter({ hasText: chamado.titulo });
  await expect(cartao).toContainText("Rua das Flores, 120, Centro");
  await cartao.getByRole("link").click();
  await expect(tecnico.getByRole("link", { name: "Visitas" }).first()).toBeVisible();
  await tecnico.getByRole("button", { name: "Cancelar visita" }).click();
  await tecnico.getByRole("dialog").getByRole("button", { name: "Cancelar visita" }).click();
  await expect(tecnico.getByRole("button", { name: "Propor visita" })).toBeVisible();
});

test("quem só acompanha vê a visita, mas não mexe nela", async ({ browser }) => {
  const { pagina: cliente } = await clienteNovo(browser);
  const chamado = await abrirChamado(cliente);
  const tecnico = await entrar(browser, CONTAS.tecnico);
  await chamar(tecnico, `/chamados/${chamado.id}/assumir`);
  const amanha = new Date(Date.now() + 36 * 3600 * 1000).toISOString().slice(0, 10);
  await chamar(tecnico, `/chamados/${chamado.id}/visita`, { data: amanha, periodo: "manha" });

  const colega = await entrar(browser, CONTAS.colega);
  await colega.goto(`/chamados/${chamado.id}`);
  const visita = colega.getByRole("region", { name: "Visita" });
  await expect(visita).toContainText("Visita proposta");
  await expect(visita.getByRole("button")).toHaveCount(0);
});
