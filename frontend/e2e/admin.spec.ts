import { expect } from "@playwright/test";
import { abrirChamado, campo, chamar, clienteNovo, CONTAS, entrar, test } from "./base";

test("admin cria um técnico, e tirar o acesso dele vale na hora", async ({ browser }) => {
  const admin = await entrar(browser, CONTAS.admin);
  const nome = `Tiago ${Date.now()}`;
  const email = `tiago${Date.now()}@teste.com`;
  await admin.goto("/admin/usuarios");
  await admin.getByRole("button", { name: "Novo usuário" }).click();
  await campo(admin, "Nome completo").fill(nome);
  await admin.getByRole("dialog").getByLabel("Email").fill(email);
  await campo(admin, "Senha inicial").fill("tecnico1234");
  await admin.getByRole("button", { name: "Criar técnico" }).click();
  await expect(admin.getByText(`${nome} já pode entrar`)).toBeVisible();

  const tecnico = await entrar(browser, email, "tecnico1234");
  await tecnico.goto("/tecnico");
  await expect(tecnico.getByRole("heading", { name: "Aguardando", level: 1 })).toBeVisible();

  await admin.getByPlaceholder("Nome ou email").fill(email);
  const chave = admin.getByRole("switch", { name: `Acesso de ${nome}` });
  await chave.click();
  await expect(chave).not.toBeChecked();
  await expect(async () => {
    await tecnico.goto("/tecnico");
    await expect(tecnico.getByRole("heading", { name: "Entrar" })).toBeVisible({ timeout: 2000 });
  }).toPass();
});

test("admin encontra um chamado resolvido e reabre", async ({ browser }) => {
  const { pagina: cliente } = await clienteNovo(browser);
  const chamado = await abrirChamado(cliente);
  const tecnico = await entrar(browser, CONTAS.tecnico);
  await chamar(tecnico, `/chamados/${chamado.id}/assumir`);
  await chamar(tecnico, `/chamados/${chamado.id}/status`, { status: "resolvido" }, "PATCH");

  // Quem resolveu não consegue desfazer; o admin consegue.
  await tecnico.goto(`/chamados/${chamado.id}`);
  await expect(tecnico.getByRole("heading", { name: chamado.titulo })).toBeVisible();
  await expect(tecnico.getByRole("button", { name: /Reabrir/ })).toHaveCount(0);

  const admin = await entrar(browser, CONTAS.admin);
  await admin.goto("/admin/chamados");
  await admin.getByPlaceholder("Título, descrição ou número").fill(`CH-${chamado.id}`);
  await admin.getByRole("link", { name: chamado.titulo }).filter({ visible: true }).first().click();
  await admin.getByRole("button", { name: /Reabrir/ }).click();
  await expect(admin.getByRole("button", { name: /Reabrir/ })).toHaveCount(0);
});
