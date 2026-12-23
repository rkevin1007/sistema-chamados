import { expect } from "@playwright/test";
import { abrirChamado, chamar, clienteNovo, CONTAS, entrar, test } from "./base";

// Roda só no projeto "celular" (tela de um Pixel 7). Os tamanhos de tela ficam em tamanhos.spec.ts.

test("cliente responde ao técnico pelo celular", async ({ browser }) => {
  const { pagina: cliente } = await clienteNovo(browser);
  const chamado = await abrirChamado(cliente);
  const tecnico = await entrar(browser, CONTAS.tecnico);
  await chamar(tecnico, `/chamados/${chamado.id}/assumir`);
  await chamar(tecnico, `/chamados/${chamado.id}/mensagens`, { texto: "Qual luz está acesa?" });

  await cliente.goto("/cliente");
  await cliente.getByRole("link", { name: chamado.titulo }).tap();
  await expect(cliente.getByRole("log")).toContainText("Qual luz está acesa?");
  await cliente.getByPlaceholder("Escreva sua mensagem").fill("Só a primeira.");
  await cliente.getByRole("button", { name: "Enviar", exact: true }).tap();
  await expect(cliente.getByRole("log")).toContainText("Só a primeira.");
});
