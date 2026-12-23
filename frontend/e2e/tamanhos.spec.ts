import { expect, type Page } from "@playwright/test";
import { CONTAS, SENHA, test } from "./base";

// Todas as telas em todos os tipos de aparelho: nada pode sobrar para o lado, sair da tela
// ou ficar pequeno demais para o dedo.

const APARELHOS = [
  { nome: "celular pequeno", largura: 320, altura: 568, toque: true },
  { nome: "celular", largura: 390, altura: 844, toque: true },
  { nome: "celular deitado", largura: 667, altura: 375, toque: true },
  { nome: "tablet em pé", largura: 768, altura: 1024, toque: true },
  { nome: "tablet deitado", largura: 1180, altura: 820, toque: true },
  { nome: "computador com janela baixa", largura: 1024, altura: 600, toque: false },
  { nome: "notebook", largura: 1366, altura: 768, toque: false },
  { nome: "monitor grande", largura: 2560, altura: 1440, toque: false },
];

const TELAS = {
  visitante: ["/", "/cadastro", "/pagina-que-nao-existe"],
  cliente: ["/cliente", "/cliente/novo", "/cliente/novo?tipo=sem_internet", "/cliente/resolvidos", "/conta", "/chamados/3"],
  tecnico: ["/tecnico", "/tecnico/atendimentos", "/tecnico/visitas", "/tecnico/equipe", "/tecnico/resolvidos", "/chamados/8", "/chamados/8/ordem", "/chamados/7/ordem/1"],
  admin: ["/admin", "/admin/chamados", "/admin/usuarios", "/admin/respostas", "/chamados/1"],
};

for (const { nome, largura, altura, toque } of APARELHOS) {
  test(`${nome} (${largura} x ${altura}): tudo cabe na tela`, async ({ browser }) => {
    // Uma janela por perfil, as quatro ao mesmo tempo.
    const problemas = await Promise.all(
      Object.entries(TELAS).map(async ([perfil, telas]) => {
        const contexto = await browser.newContext({
          ...test.info().project.use,
          viewport: { width: largura, height: altura },
          isMobile: toque,
          hasTouch: toque,
        });
        const pagina = await contexto.newPage();
        const achados: string[] = [];
        pagina.on("pageerror", (e) => achados.push(`${pagina.url()}: ${e.message}`));
        if (perfil !== "visitante") {
          const email = CONTAS[perfil as keyof typeof CONTAS];
          const resposta = await pagina.request.post("/api/auth/login", {
            headers: { origin: "http://localhost:3010" },
            data: { email, senha: SENHA },
          });
          expect(resposta.ok()).toBeTruthy();
        }
        for (const tela of telas) {
          await pagina.goto(tela);
          if (perfil !== "visitante") {
            await expect(pagina.getByRole("heading", { level: 1 }).filter({ visible: true })).toBeVisible();
          }
          await expect(pagina.locator(".animate-pulse").filter({ visible: true })).toHaveCount(0);
          achados.push(...(await medir(pagina, largura, toque)).map((p) => `${tela}: ${p}`));
        }
        return achados;
      }),
    );
    expect(problemas.flat()).toEqual([]);
  });
}

/** O que não cabe nesta tela, em frases. Lista vazia = tudo certo. */
function medir(pagina: Page, largura: number, toque: boolean) {
  return pagina.evaluate(
    ({ largura, toque }) => {
      const problemas: string[] = [];
      const nome = (e: Element) => (e.getAttribute("aria-label") ?? (e as HTMLElement).innerText).trim().replace(/\s+/g, " ").slice(0, 50);
      // Compara com a largura do aparelho: no celular, innerWidth cresce junto com o que sobra e esconderia o erro.
      const sobra = Math.max(document.documentElement.scrollWidth, window.innerWidth) - largura;
      if (sobra > 0) problemas.push(`a página passa ${sobra}px da largura`);

      const rolaDeLado = (e: Element) => {
        for (let pai = e.parentElement; pai; pai = pai.parentElement) {
          if (["auto", "scroll"].includes(getComputedStyle(pai).overflowX) && pai.scrollWidth > pai.clientWidth) return true;
        }
        return false;
      };
      for (const e of document.querySelectorAll("button, a[href], input, select, textarea")) {
        const r = e.getBoundingClientRect();
        if (r.width <= 2 || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        if ((r.left < -1 || r.right > largura + 1) && !rolaDeLado(e)) problemas.push(`"${nome(e)}" sai da tela`);
        if (e.tagName === "BUTTON" && e.scrollWidth > e.clientWidth + 1) problemas.push(`"${nome(e)}" não cabe no botão`);
        if (toque && e.tagName === "BUTTON" && r.height < 40) problemas.push(`"${nome(e)}" tem só ${Math.round(r.height)}px de altura`);
      }

      // Menu: nenhum nome cortado, e nada escondido abaixo da tela.
      for (const menu of document.querySelectorAll("nav")) {
        for (const item of menu.querySelectorAll("a, button")) {
          if (!item.checkVisibility()) continue;
          const r = item.getBoundingClientRect();
          if (item.scrollWidth > item.clientWidth + 1) problemas.push(`"${nome(item)}" aparece cortado no menu`);
          if (r.bottom > window.innerHeight + 1) problemas.push(`"${nome(item)}" fica abaixo da tela no menu`);
        }
      }
      return problemas;
    },
    { largura, toque },
  );
}
