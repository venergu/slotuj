type Runtime = { navigator?: { userAgent?: string } };

const { navigator } = globalThis as Runtime;

export const onWorkers = navigator?.userAgent === "Cloudflare-Workers";

export const ADDRESS_HEADER = onWorkers ? "cf-connecting-ip" : "x-forwarded-for";
