import site from "../.open-next/worker.js";

const DAILY_CALLS = {
  "0 2 * * *": "/api/demo",
  "0 9 * * *": "/api/reminders",
};

const worker = {
  fetch: site.fetch,
  async scheduled({ cron }, env, context) {
    const address = new URL(DAILY_CALLS[cron], env.BETTER_AUTH_URL);
    const headers = { authorization: `Bearer ${env.CRON_SECRET}` };
    const response = await site.fetch(new Request(address, { headers }), env, context);

    if (!response.ok) throw new Error(`${address.pathname} answered ${response.status}`);

    await response.arrayBuffer();
  },
};

export default worker;
