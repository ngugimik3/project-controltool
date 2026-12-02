import { betterAuth, type BetterAuthOptions } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { username } from "better-auth/plugins";
import { prisma } from "./prisma";

const extraOrigins = (process.env.TRUSTED_ORIGINS ?? "")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

const allowedEmailDomains = (process.env.AUTH_ALLOWED_EMAIL_DOMAINS ?? "")
  .split(",")
  .map((value) => value.trim().toLowerCase())
  .filter(Boolean);

/** Shared options. The Next.js instance in lib/auth.ts adds the cookie plugin. */
export const baseOptions = {
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, autoSignIn: false },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        input: false,
      },
    },
    validateUserInfo: ({ user }) => {
      if (!allowedEmailDomains.length) return;
      const email = String(user.email ?? "").toLowerCase();
      const domain = email.split("@")[1] ?? "";
      if (!allowedEmailDomains.includes(domain)) {
        return {
          error: "email_domain_not_allowed",
          errorDescription: "This email domain is not allowed to sign in.",
        };
      }
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 7 },
  trustedOrigins: ["http://localhost:3000", ...extraOrigins],
} satisfies BetterAuthOptions;

/** Instance for scripts and password hashing. It never touches request cookies. */
export const authCore = betterAuth({
  ...baseOptions,
  plugins: [username()],
});
