import { expect, type Page } from "@playwright/test";
import { abrirChamado, chamar, clienteNovo, CONTAS, entrar, test } from "./base";

/** O dia de hoje no fuso em que o provedor atende, como a API espera. */
const HOJE = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(new Date());

async function assinar(pagina: Page) {
  const quadro = pagina.getByRole("img", { name: "Espaço para assinar" });
  await quadro.scrollIntoViewIfNeeded();
  const { x, y, width, height } = (await quadro.boundingBox())!;
  await pagina.mouse.move(x + width * 0.2, y + height * 0.6);
  await pagina.mouse.down();
  for (let i = 1; i <= 12; i++) await pagina.mouse.move(x + width * (0.2 + i * 0.04), y + height * (0.5 + Math.sin(i) * 0.2));
  await pagina.mouse.up();
  await expect(pagina.getByRole("img", { name: "Assinatura feita" })).toBeVisible();
}

test("no dia da visita, o técnico preenche a ordem, o cliente assina e o chamado termina", async ({ browser }) => {
  const { pagina: cliente } = await clienteNovo(browser);
  const chamado = await abrirChamado(cliente);
  const tecnico = await entrar(browser, CONTAS.tecnico);
  const url = `/chamados/${chamado.id}`;
  await chamar(tecnico, `${url}/assumir`);

  // Sem visita confirmada, a página explica por que não abre.
  await tecnico.goto(`${url}/ordem`);
  await expect(tecnico.getByRole("heading", { name: "Ainda não dá para preencher" })).toBeVisible();
  await chamar(tecnico, `${url}/visita`, { data: HOJE, periodo: "tarde" });
  await chamar(cliente, `${url}/visita/confirmar`, { endereco: "Rua das Flores, 120, Centro" });

  await tecnico.goto(url);
  await tecnico.getByRole("link", { name: "Preencher ordem de serviço" }).click();
  await tecnico.getByLabel("O que foi feito").fill("Troquei o conector e testei com o cliente.");
  await tecnico.getByLabel("Material usado").fill("2 conectores");
  await tecnico.getByLabel("Escolher fotos do serviço").setInputFiles({ name: "poste.png", mimeType: "image/png", buffer: await cliente.screenshot() });
  await expect(tecnico.getByAltText("Foto 1")).toBeVisible();
  const concluir = tecnico.getByRole("button", { name: "Concluir ordem de serviço" });
  const aviso = tecnico.getByRole("main").getByRole("alert");
  await concluir.click();
  await expect(aviso).toContainText("Diga se o problema foi resolvido");
  await tecnico.getByText("Sim, está funcionando").click();
  await concluir.click();
  await expect(aviso).toContainText("Peça a assinatura do cliente");
  await assinar(tecnico);
  await concluir.click();
  await expect(tecnico).toHaveURL(/\/ordem\/\d+$/);

  // O cliente encontra a ordem no chamado resolvido, com a assinatura e a foto carregadas.
  await cliente.goto(url);
  await expect(cliente.getByText("Chamado resolvido", { exact: true })).toBeVisible();
  await cliente.getByRole("link", { name: /^OS \d+/ }).click();
  await expect(cliente.getByText("Troquei o conector e testei com o cliente.", { exact: true })).toBeVisible();
  for (const nome of ["Assinatura de Paula Teste", "Foto 1 do serviço"]) {
    await expect.poll(() => cliente.getByAltText(nome).evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(50);
  }
  // No papel sai só o documento, sem o menu.
  await cliente.emulateMedia({ media: "print" });
  await expect(cliente.getByRole("navigation", { name: "Principal" })).toHaveCount(0);
  await expect(cliente.getByRole("button", { name: "Imprimir ou salvar em PDF" })).toBeHidden();
  await expect(cliente.getByRole("heading", { name: /Ordem de serviço \d+/ })).toBeVisible();
});
