import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components desativado: toda a tela de planejamento depende da sessão do usuário
  // (cookies do Supabase), então a renderização é sempre dinâmica por requisição.
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // O endereço antigo da página de Perfil leva à seção Perfil das Configurações (feature 020, FR-003).
  // Os redirects rodam antes das páginas; sem idioma, o proxy acrescenta o idioma antes.
  async redirects() {
    return [
      { source: "/:lang/profile", destination: "/:lang/settings/profile", permanent: true },
      // A Lista de Desejos virou a página Listas (feature 023, FR-002); a query (?view=) é repassada
      { source: "/:lang/wishlist", destination: "/:lang/lists", permanent: true },
    ];
  },
  experimental: {
    serverActions: {
      // Foto do perfil até 2 MB + sobra do multipart (specs/005-user-profile/research.md R4)
      bodySizeLimit: "3mb",
    },
  },
};

export default nextConfig;
