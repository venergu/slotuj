import { refuseStranger } from "@/server/cron";
import { refreshDemo } from "@/server/demo-data";

export async function GET(request: Request): Promise<Response> {
  const refusal = refuseStranger(request);

  if (refusal) return refusal;

  const password = process.env.DEMO_PASSWORD;

  if (!password) return new Response("Demo is turned off", { status: 503 });

  return Response.json({ salons: await refreshDemo(password) });
}
