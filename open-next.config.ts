import { defineCloudflareConfig } from "@opennextjs/cloudflare";

const config = {
  ...defineCloudflareConfig(),
  buildCommand: "WORKERS=1 BETTER_AUTH_SECRET=only-for-building npx next build",
};

export default config;
