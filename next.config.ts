import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  redirects: async () => [
    { source: "/rezerwacja", destination: "/", permanent: false },
    {
      source: "/rezerwacja/zajety-termin",
      destination: "/salon/zaklad-brzytwa/zajety-termin",
      permanent: false,
    },
  ],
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
