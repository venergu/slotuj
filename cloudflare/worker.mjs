const DAILY_CALLS = {
  "0 2 * * *": "/api/demo",
  "0 9 * * *": "/api/reminders",
};
const TRIES = 4;
const PAUSE = 30_000;

async function call(address, secret) {
  const response = await fetch(address, { headers: { authorization: `Bearer ${secret}` } });
  const isAnswer = response.headers.get("content-type")?.includes("application/json");

  await response.arrayBuffer();

  return response.ok && isAnswer;
}

const worker = {
  fetch(request, { SITE }) {
    const { pathname, search } = new URL(request.url);

    return Response.redirect(new URL(pathname + search, SITE).href, 302);
  },
  async scheduled({ cron }, { SITE, CRON_SECRET }) {
    const address = new URL(DAILY_CALLS[cron], SITE);

    for (let attempt = 1; attempt <= TRIES; attempt += 1) {
      if (await call(address, CRON_SECRET)) return;

      await new Promise((resolve) => setTimeout(resolve, PAUSE));
    }

    throw new Error(`${address.pathname} did not answer`);
  },
};

export default worker;
