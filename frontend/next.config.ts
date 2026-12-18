import type { NextConfig } from "next";

// As chamadas do navegador para /api/* passam pelas rotas em src/app/api/,
// que colocam o token do cookie no pedido e repassam para a API FastAPI
// (endereço na variável API_URL, lida em tempo de execução).
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Gera uma versão enxuta para rodar no Docker (node server.js).
  output: "standalone",
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
