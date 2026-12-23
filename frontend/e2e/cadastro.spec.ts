import { expect, test } from "@playwright/test";
import { abrirChamado, campo, chamar, CONTAS, entrar, SENHA } from "./base";

test("o contato do cadastro chega ao técnico e já preenche a visita", async ({ browser, page: cliente }) => {
  const nome = `Rita ${Date.now()}`;
  const email = `rita${Date.now()}@teste.com`;
  await cliente.goto("/cadastro");
  await campo(cliente, "Nome completo").fill(nome);
  await campo(cliente, "Email").fill(email);
  await cliente.getByLabel("Telefone").fill("11987654321");
  await expect(cliente.getByLabel("Telefone")).toHaveValue("(11) 98765-4321");
  await cliente.getByLabel("Endereço").fill("Rua das Palmeiras, 10, Centro");
  await campo(cliente, "Senha").fill(SENHA);
  await campo(cliente, "Repita a senha").fill(SENHA);
  await cliente.getByRole("button", { name: "Criar conta e entrar" }).click();
  await expect(cliente).toHaveURL(/\/cliente$/);
  const chamado = await abrirChamado(cliente);

  const admin = await entrar(browser, CONTAS.admin);
  await admin.goto("/admin/usuarios");
  await admin.getByPlaceholder("Nome ou email").fill(email);
  await admin.getByRole("button", { name: `Editar cadastro de ${nome}` }).click();
  await admin.getByRole("dialog").getByLabel("Plano contratado").fill("Fibra 700 mega");
  await admin.getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(admin.getByText("(11) 98765-4321, Fibra 700 mega")).toBeVisible();

  const tecnico = await entrar(browser, CONTAS.tecnico);
  await tecnico.goto(`/chamados/${chamado.id}`);
  await expect(tecnico.getByRole("link", { name: "Ligar para (11) 98765-4321" })).toHaveAttribute("href", "tel:+5511987654321");
  await expect(tecnico.getByText("Rua das Palmeiras, 10, Centro")).toBeVisible();
  await expect(tecnico.getByText("Fibra 700 mega")).toBeVisible();
  await chamar(tecnico, `/chamados/${chamado.id}/assumir`);
  const amanha = new Date(Date.now() + 36 * 3600 * 1000).toISOString().slice(0, 10);
  await chamar(tecnico, `/chamados/${chamado.id}/visita`, { data: amanha, periodo: "manha" });

  await cliente.goto(`/chamados/${chamado.id}`);
  await cliente.getByRole("button", { name: "Confirmar visita" }).click();
  await expect(cliente.getByLabel("Endereço da visita")).toHaveValue("Rua das Palmeiras, 10, Centro");
});

test("cada um muda os próprios dados em Sua conta", async ({ browser }) => {
  const pagina = await entrar(browser, CONTAS.colega);
  await pagina.goto("/conta");
  await expect(pagina.getByLabel("Endereço")).toHaveCount(0); // só o cliente tem endereço
  await pagina.getByLabel("Telefone").fill("1133334444");
  await pagina.getByRole("button", { name: "Salvar dados" }).click();
  await expect(pagina.getByText("Dados salvos")).toBeVisible();
  await pagina.reload();
  await expect(pagina.getByLabel("Telefone")).toHaveValue("(11) 3333-4444");
});
