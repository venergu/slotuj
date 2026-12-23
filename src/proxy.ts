import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/server/auth";

function sendToSignIn(request: NextRequest): NextResponse {
  const isClientPage = request.nextUrl.pathname.startsWith("/konto");

  return NextResponse.redirect(new URL(isClientPage ? "/logowanie" : "/", request.url));
}

export async function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) return sendToSignIn(request);

  const { headers, response: session } = await auth.api.getSession({
    headers: request.headers,
    returnHeaders: true,
  });
  const response = session ? NextResponse.next() : sendToSignIn(request);

  for (const cookie of headers.getSetCookie()) response.headers.append("set-cookie", cookie);

  return response;
}

export const config = { matcher: ["/panel/:path*", "/moj-dzien/:path*", "/konto/:path*"] };
