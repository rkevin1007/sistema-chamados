import { type Browser, expect, type Page, test } from "@playwright/test";

// Peças usadas por todos os testes de tela.

export const SENHA = "demo12345"; // a senha das contas de demonstração (app/seed.py)
export const CONTAS = {
  cliente: "cliente@demo.com",
  tecnico: "tecnico@demo.com",
  colega: "bia@demo.com",
  admin: "admin@demo.com",
};

const ORIGEM = { origin: "http://localhost:3010" };
let contador = 0;
const unico = () => `${Date.now().toString(36)}${process.pid.toString(36)}${contador++}`;

/** Abre uma janela separada (cookies próprios) e entra sem passar pela tela de login. */
export async function entrar(browser: Browser, email: string, senha = SENHA): Promise<Page> {
  const contexto = await browser.newContext(test.info().project.use);
  const pagina = await contexto.newPage();
  const resposta = await pagina.request.post("/api/auth/login", { headers: ORIGEM, data: { email, senha } });
  expect(resposta.ok(), await resposta.text()).toBeTruthy();
  return pagina;
}

/** Chama a API como a pessoa logada nesta página. */
export async function chamar<T = { id: number }>(pagina: Page, caminho: string, dados?: unknown, metodo = "POST"): Promise<T> {
  const resposta = await pagina.request.fetch(`/api${caminho}`, { method: metodo, headers: ORIGEM, data: dados });
  expect(resposta.ok(), await resposta.text()).toBeTruthy();
  return resposta.json();
}

/** Uma conta de cliente nova, já logada, para o teste não depender dos chamados do seed. */
export async function clienteNovo(browser: Browser, nome = "Paula Teste") {
  const pagina = await (await browser.newContext(test.info().project.use)).newPage();
  const email = `${unico()}@teste.com`;
  const resposta = await pagina.request.post("/api/auth/registrar", { headers: ORIGEM, data: { nome, email, senha: SENHA } });
  expect(resposta.ok(), await resposta.text()).toBeTruthy();
  return { pagina, email };
}

/** Abre um chamado pela API e devolve o número e o título (único). */
export async function abrirChamado(pagina: Page, titulo = "Internet caindo") {
  const completo = `${titulo} ${unico()}`;
  const { id } = await chamar(pagina, "/chamados", {
    titulo: completo,
    descricao: "Desde ontem a conexão cai várias vezes por dia.",
    categoria: "sem_internet",
    prioridade: "alta",
  });
  return { id, titulo: completo };
}

/** Os e-mails que o sistema enviaria. A API de teste guarda em vez de enviar (tests/servidor_telas.py). */
export async function emailsPara(pagina: Page, email: string) {
  const buscar = async () => {
    const resposta = await pagina.request.get("http://127.0.0.1:8010/teste/emails", { params: { para: email } });
    return (await resposta.json()) as { assunto: string; texto: string; botao: [string, string] | null }[];
  };
  await expect.poll(async () => (await buscar()).length).toBeGreaterThan(0);
  return buscar();
}

/**
 * Um campo pelo rótulo, só se estiver visível. O Next guarda a página anterior escondida,
 * então pode existir outro campo com o mesmo nome que ninguém vê.
 */
export function campo(pagina: Page, rotulo: string) {
  return pagina.getByLabel(rotulo, { exact: true }).filter({ visible: true });
}
