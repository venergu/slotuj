import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { db } from "./db";

export const auth = betterAuth({
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  user: {
    additionalFields: {
      role: { type: ["owner", "employee"], required: true, input: false },
      staffId: { type: ["kuba", "marta", "igor"], required: false, input: false },
    },
  },
  plugins: [nextCookies()],
});
