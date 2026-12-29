import type { NextConfig } from "next";

const CONTENT_RULES = [
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
].join("; ");

const WORKERS_ALIASES = {
  "@/generated/prisma/client": "./src/generated/prisma-workers/client.ts",
};

const UNUSED_ON_WORKERS = [
  "node_modules/prisma/**",
  "node_modules/@prisma/dev/**",
  "node_modules/@electric-sql/**",
  "node_modules/@prisma/client/runtime/*{mysql,sqlite,sqlserver,cockroachdb,small}*",
];

const nextConfig: NextConfig = {
  agentRules: false,
  poweredByHeader: false,
  outputFileTracingExcludes: process.env.WORKERS ? { "/*": UNUSED_ON_WORKERS } : {},
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: CONTENT_RULES },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=()" },
      ],
    },
  ],
  redirects: async () => [
    { source: "/rezerwacja", destination: "/", permanent: false },
    {
      source: "/rezerwacja/zajety-termin",
      destination: "/salon/zaklad-brzytwa/zajety-termin",
      permanent: false,
    },
  ],
  turbopack: {
    resolveAlias: process.env.WORKERS ? WORKERS_ALIASES : {},
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
