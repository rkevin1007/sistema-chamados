import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

// Testes de tela: um Chrome de verdade usa o site como um cliente, um técnico ou um admin usariam.
// O Playwright sobe uma API com banco temporário (8010) e o site (3010), sem tocar no Docker nem no .env.

const CI = !!process.env.CI;
const RAIZ = path.resolve(__dirname, "..");
const venv = path.join(RAIZ, "venv", "Scripts", "python.exe");
const python = existsSync(venv) ? `"${venv}"` : "python";

export default defineConfig({
  testDir: "e2e",
  // Cada teste cria o próprio chamado, então dá para rodar vários ao mesmo tempo.
  fullyParallel: true,
  workers: 3,
  retries: CI ? 1 : 0,
  forbidOnly: CI,
  reporter: CI ? [["list"], ["html", { open: "never" }]] : "list",
  timeout: 60_000, // vários testes abrem duas ou três pessoas, cada uma no seu navegador
  expect: { timeout: 10_000 },
  use: {
    baseURL: "http://localhost:3010",
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    // No computador usa o Chrome já instalado; na CI, o navegador do próprio Playwright.
    channel: CI ? undefined : "chrome",
  },
  projects: [
    { name: "computador", testIgnore: /celular\.spec\.ts/, use: { ...devices["Desktop Chrome"], channel: CI ? undefined : "chrome" } },
    {
      name: "celular",
      testMatch: /celular\.spec\.ts/,
      use: { ...devices["Pixel 7"], channel: CI ? undefined : "chrome" },
    },
  ],
  webServer: [
    {
      command: `${python} tests/servidor_telas.py`,
      cwd: RAIZ,
      url: "http://127.0.0.1:8010/status",
      reuseExistingServer: !CI,
    },
    {
      command: "npx next start -p 3010",
      url: "http://localhost:3010",
      env: { API_URL: "http://127.0.0.1:8010" },
      reuseExistingServer: !CI,
    },
  ],
});
