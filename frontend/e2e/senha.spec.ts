import { expect, test } from "@playwright/test";
import { campo, clienteNovo, CONTAS, emailsPara, entrar, SENHA } from "./base";

const NOVA = "novasenha123";

test("troca a própria senha e continua conectado", async ({ browser }) => {
  const { pagina, email } = await clienteNovo(browser);
  const outroAparelho = await entrar(browser, email);
  await pagina.goto("/cliente");
  await pagina.getByRole("link", { name: /Paula Teste/ }).click();

  await campo(pagina, "Senha atual").fill("senhaerrada1");
  await campo(pagina, "Nova senha").fill(NOVA);
  await campo(pagina, "Repita a nova senha").fill(NOVA);
  await pagina.getByRole("button", { name: "Trocar senha" }).click();
  await expect(pagina.getByRole("alert").filter({ hasText: "A senha atual está incorreta" })).toBeVisible();

  await campo(pagina, "Senha atual").fill(SENHA);
  await pagina.getByRole("button", { name: "Trocar senha" }).click();
  await expect(pagina.getByText("Senha trocada")).toBeVisible();

  await pagina.goto("/cliente");
  await expect(pagina.getByRole("heading", { name: /Tudo certo/ })).toBeVisible();
  await outroAparelho.goto("/cliente");
  await expect(outroAparelho.getByRole("heading", { name: "Entrar" })).toBeVisible();
});

test("recupera a senha pelo link do e-mail", async ({ browser, page }) => {
  const { email } = await clienteNovo(browser);
  await page.goto("/");
  await page.getByRole("link", { name: "Esqueci minha senha" }).click();
  await expect(page.getByRole("heading", { name: "Esqueci minha senha" })).toBeVisible();
  await campo(page, "Email").fill(email);
  await page.getByRole("button", { name: "Enviar link" }).click();
  await expect(page.getByRole("heading", { name: "Veja seu e-mail" })).toBeVisible();

  const [mensagem] = await emailsPara(page, email);
  const link = mensagem.botao![1];
  await page.goto(link);
  await campo(page, "Nova senha").fill(NOVA);
  await campo(page, "Repita a nova senha").fill("outracoisa1");
  await page.getByRole("button", { name: "Salvar nova senha" }).click();
  await expect(page.getByText("As senhas não conferem.")).toBeVisible();
  await campo(page, "Repita a nova senha").fill(NOVA);
  await page.getByRole("button", { name: "Salvar nova senha" }).click();
  await expect(page.getByRole("heading", { name: "Senha criada" })).toBeVisible();

  await page.getByRole("link", { name: "Entrar" }).click();
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  await campo(page, "Email").fill(email);
  await campo(page, "Senha").fill(NOVA);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page).toHaveURL(/\/cliente$/);
});

test("admin gera uma senha provisória e a pessoa cria a própria ao entrar", async ({ browser, page }) => {
  const nome = `Rita ${Date.now()}`;
  const { email } = await clienteNovo(browser, nome);
  const admin = await entrar(browser, CONTAS.admin);
  await admin.goto("/admin/usuarios");
  await admin.getByPlaceholder("Nome ou email").fill(email);
  await admin.getByRole("button", { name: `Gerar senha provisória para ${nome}` }).click();
  await admin.getByRole("button", { name: "Gerar senha", exact: true }).click();
  const provisoria = await admin.getByRole("status", { name: "Senha provisória" }).innerText();

  await page.goto("/");
  await campo(page, "Email").fill(email);
  await campo(page, "Senha").fill(provisoria);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Crie sua senha" })).toBeVisible();
  await campo(page, "Senha provisória").fill(provisoria);
  await campo(page, "Nova senha").fill(NOVA);
  await campo(page, "Repita a nova senha").fill(NOVA);
  await page.getByRole("button", { name: "Salvar e continuar" }).click();
  await expect(page.getByRole("heading", { name: /Tudo certo/ })).toBeVisible();
});
