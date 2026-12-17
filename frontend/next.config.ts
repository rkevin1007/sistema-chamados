import type { NextConfig } from "next";

// Endereço da API FastAPI (main.py). Pode ser trocado com a variável API_URL.
const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // O navegador chama /api/... e o Next repassa para a API Python.
  // Assim não é preciso liberar CORS no FastAPI.
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_URL}/:path*`,
      },
    ];
  },
};

export default nextConfig;
