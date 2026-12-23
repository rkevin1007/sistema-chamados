import { expect } from "@playwright/test";
import { campo, clienteNovo, SENHA, test } from "./base";

test("página protegida pede login e depois volta para onde a pessoa ia", async ({ browser, page }) => {
  const { email } = await clienteNovo(browser);
  await page.goto("/cliente/resolvidos");
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await campo(page, "Email").fill(email);
  await campo(page, "Senha").fill(SENHA);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/cliente\/resolvidos$/);

  // Cliente não entra na área da equipe, nem digitando o endereço.
  await page.goto("/admin/usuarios");
  await expect(page).toHaveURL(/\/cliente$/);

  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await page.goto("/cliente");
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
});

test("senha errada avisa, e depois de cinco pede para esperar", async ({ browser, page }) => {
  const { email } = await clienteNovo(browser);
  await page.goto("/");
  await campo(page, "Email").fill(email);
  await campo(page, "Senha").fill("senhaerrada1");
  const aviso = page.getByRole("alert").filter({ hasText: /\w/ });
  for (let i = 1; i <= 6; i++) {
    const resposta = page.waitForResponse("**/api/auth/login");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    expect((await resposta).status()).toBe(i <= 5 ? 401 : 429);
    await expect(aviso).toContainText(i <= 5 ? "Email ou senha incorretos" : "Muitas tentativas. Espere 15 minutos");
  }
});

test("entra com um clique na conta de demonstração", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Administrador/ }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Equipe técnica" })).toBeVisible();
});

test("o modo escuro continua escolhido na próxima visita", async ({ browser }) => {
  const { pagina } = await clienteNovo(browser);
  await pagina.goto("/cliente");
  const escuro = pagina.getByRole("button", { name: "Escuro", exact: true });
  await expect(pagina.locator("body")).not.toHaveCSS("background-color", "rgb(8, 9, 10)");
  await escuro.click();
  await expect(pagina.locator("body")).toHaveCSS("background-color", "rgb(8, 9, 10)");
  await pagina.reload();
  await expect(escuro).toHaveAttribute("aria-pressed", "true");
  await expect(pagina.locator("body")).toHaveCSS("background-color", "rgb(8, 9, 10)");
});

test("endereço que não existe explica em português e leva de volta ao início", async ({ browser, page }) => {
  const resposta = await page.goto("/pagina-que-nao-existe");
  expect(resposta?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Esta página não existe" })).toBeVisible();
  await page.getByRole("link", { name: "Voltar ao início" }).click();
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();

  // Quem já entrou volta para a própria área.
  const { pagina: cliente } = await clienteNovo(browser);
  await cliente.goto("/pagina-que-nao-existe");
  await cliente.getByRole("link", { name: "Voltar ao início" }).click();
  await expect(cliente).toHaveURL(/\/cliente$/);
});
