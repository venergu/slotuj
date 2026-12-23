import { buildCalendarFile } from "@/features/booking/calendar-file";
import { isUuid } from "@/lib/parse";
import { findReservation } from "@/server/visit-emails";

type Context = RouteContext<"/api/visits/[visit]/calendar">;

export async function GET(_request: Request, { params }: Context): Promise<Response> {
  const { visit } = await params;
  const found = isUuid(visit) ? await findReservation(visit) : null;

  if (!found || found.row.cancelledAt) return new Response("Not found", { status: 404 });

  return new Response(buildCalendarFile(found.reservation), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Disposition": 'attachment; filename="wizyta.ics"',
      "Content-Type": "text/calendar; charset=utf-8",
    },
  });
}
