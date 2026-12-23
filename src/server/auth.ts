import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { SHORTEST_PASSWORD } from "@/features/account/password";
import { sendAddressCheck, sendPasswordReset } from "./account-emails";
import { claimVisits } from "./claim-visits";
import { db } from "./db";

const TOKEN_LIFETIME = 5 * 60;
const LONGEST_NAME = 100;

const UNUSED_PATHS = [
  "/list-sessions",
  "/revoke-session",
  "/revoke-sessions",
  "/revoke-other-sessions",
  "/update-session",
  "/update-user",
];

async function isPersonal(id: string): Promise<boolean> {
  return (await db.user.count({ where: { id, shared: false } })) > 0;
}

const keepSharedPasswords = createAuthMiddleware(async (context) => {
  if (context.path !== "/change-password") return;

  const session = await getSessionFromCtx(context, { disableCookieCache: true });

  if (!session || session.user.shared) throw new APIError("FORBIDDEN");
});

export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: SHORTEST_PASSWORD,
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user, token }) {
      if (await isPersonal(user.id)) sendPasswordReset({ to: user.email, token });
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    async sendVerificationEmail({ user, token }) {
      sendAddressCheck({ to: user.email, token });
    },
    afterEmailVerification: claimVisits,
  },
  session: { cookieCache: { enabled: true, strategy: "jwt", maxAge: TOKEN_LIFETIME } },
  user: {
    additionalFields: {
      role: {
        type: ["owner", "employee", "client"],
        required: true,
        input: false,
        defaultValue: "client",
      },
      salonId: { type: "string", required: false, input: false },
      staffId: { type: "string", required: false, input: false },
      shared: { type: "boolean", required: true, input: false, defaultValue: false },
    },
  },
  databaseHooks: {
    session: {
      create: {
        async after({ userId }) {
          const user = await db.user.findUnique({ where: { id: userId } });

          if (user) await claimVisits(user);
        },
      },
    },
    user: {
      create: {
        async before(user) {
          const name = user.name.trim();

          if (!name || name.length > LONGEST_NAME) throw new APIError("BAD_REQUEST");

          return { data: { ...user, name, image: null } };
        },
      },
    },
  },
  disabledPaths: UNUSED_PATHS,
  hooks: { before: keepSharedPasswords },
  plugins: [nextCookies()],
});
