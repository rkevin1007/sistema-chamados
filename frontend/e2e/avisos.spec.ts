import { expect, test } from "@playwright/test";
import { abrirChamado, chamar, clienteNovo, CONTAS, emailsPara, entrar } from "./base";

test("cliente recebe o aviso por e-mail, e pode desligar", async ({ browser }) => {
  const { pagina: cliente, email } = await clienteNovo(browser);
  const primeiro = await abrirChamado(cliente);
  const segundo = await abrirChamado(cliente);
  const tecnico = await entrar(browser, CONTAS.tecnico);

  await chamar(tecnico, `/chamados/${primeiro.id}/assumir`);
  const [aviso] = await emailsPara(cliente, email);
  expect(aviso.assunto).toContain("Carlos está cuidando do seu chamado");
  await cliente.goto(aviso.botao![1]);
  await expect(cliente.getByRole("heading", { name: primeiro.titulo })).toBeVisible();

  await cliente.goto("/conta");
  const chave = cliente.getByRole("switch", { name: "Avisos por e-mail" });
  await expect(chave).toBeChecked();
  const salvou = cliente.waitForResponse((r) => r.request().method() === "PATCH" && r.ok());
  await chave.click();
  await salvou;
  await cliente.reload();
  await expect(chave).not.toBeChecked();

  await chamar(tecnico, `/chamados/${segundo.id}/assumir`);
  await chamar(tecnico, `/chamados/${segundo.id}/status`, { status: "resolvido" }, "PATCH");
  expect(await emailsPara(cliente, email)).toHaveLength(1);
});
