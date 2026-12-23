import { expect } from "@playwright/test";
import { abrirChamado, chamar, clienteNovo, CONTAS, entrar, test } from "./base";

test("cliente manda uma foto na conversa e o técnico vê", async ({ browser }) => {
  const { pagina: cliente } = await clienteNovo(browser);
  const chamado = await abrirChamado(cliente);
  const tecnico = await entrar(browser, CONTAS.tecnico);
  await chamar(tecnico, `/chamados/${chamado.id}/assumir`);

  await cliente.goto(`/chamados/${chamado.id}`);
  const seletor = cliente.getByLabel("Escolher foto");
  await seletor.setInputFiles({ name: "contrato.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.7") });
  await expect(cliente.getByText("Envie uma foto em JPG, PNG ou WebP.")).toBeVisible();

  // Diz que é PNG, mas não é: quem percebe é a API, e a foto continua no campo.
  await seletor.setInputFiles({ name: "falsa.png", mimeType: "image/png", buffer: Buffer.from("isto não é uma imagem") });
  await cliente.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(cliente.getByRole("alert").filter({ hasText: "Envie uma foto em JPG" })).toBeVisible();
  await cliente.getByRole("button", { name: "Remover foto" }).click();

  await seletor.setInputFiles({ name: "luz.png", mimeType: "image/png", buffer: await cliente.screenshot() }); // um PNG de verdade
  await cliente.getByPlaceholder("Escreva sua mensagem").fill("A luz ficou vermelha");
  await cliente.getByRole("button", { name: "Enviar", exact: true }).click();
  await expect(cliente.getByRole("log").getByAltText("Foto enviada por Paula")).toBeVisible();

  await tecnico.goto(`/chamados/${chamado.id}`);
  const foto = tecnico.getByRole("log").getByAltText("Foto enviada por Paula");
  await expect(foto).toBeVisible();
  await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(500);
  await expect(tecnico.getByRole("log")).toContainText("A luz ficou vermelha");
  // A conversa abre no fim, mesmo com a imagem chegando depois do texto.
  const sobra = await tecnico.getByRole("log").evaluate((c) => c.scrollHeight - c.scrollTop - c.clientHeight);
  expect(sobra).toBeLessThan(5);
  await foto.click();
  await expect(tecnico.getByRole("dialog", { name: "Foto enviada por Paula" })).toBeVisible();
});
