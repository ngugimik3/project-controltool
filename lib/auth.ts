import { genericOAuth } from "better-auth/plugins";
import { betterAuth, type BetterAuthOptions } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { baseOptions } from "./auth-config";
import { prisma } from "./prisma";
import { normalizeRole, type Role } from "./roles";

const sharedOptions = baseOptions as BetterAuthOptions;
const existingAccount = sharedOptions.account;
const existingAccountLinking = existingAccount?.accountLinking;
const existingTrustedProviders = existingAccountLinking?.trustedProviders;
const trustedProviders = Array.isArray(existingTrustedProviders)
  ? Array.from(new Set([...existingTrustedProviders, "zoho"]))
  : ["zoho"];

export const auth = betterAuth({
  ...baseOptions,
  account: {
    ...existingAccount,
    accountLinking: {
      ...existingAccountLinking,
      trustedProviders,
    },
  },
  // nextCookies() must be the last plugin.
  plugins: [
    genericOAuth({
      config: [
        {
          providerId: "zoho",
          clientId: process.env.ZOHO_CLIENT_ID!,
          clientSecret: process.env.ZOHO_CLIENT_SECRET!,
          authorizationUrl: "https://accounts.zoho.eu/oauth/v2/auth",
          tokenUrl: "https://accounts.zoho.eu/oauth/v2/token",
          scopes: ["AaaServer.profile.READ"],
          accessType: "offline",
          getUserInfo: async (tokens) => {
            const res = await fetch("https://accounts.zoho.eu/oauth/user/info", {
              headers: {
                Authorization: `Zoho-oauthtoken ${tokens.accessToken}`,
              },
            });
            if (!res.ok) return null;

            const profile = await res.json();
            const email = profile.Email;
            if (!email) return null;

            return {
              id: String(profile.ZUID ?? email),
              email,
              name:
                profile.Display_Name ||
                [profile.First_Name, profile.Last_Name]
                  .filter(Boolean)
                  .join(" ") ||
                email.split("@")[0],
              emailVerified: true,
              createdAt: new Date(),
              updatedAt: new Date(),
            };
          },
        },
      ],
    }),
    username(),
    nextCookies(),
  ],
});

export interface SessionUser {
  id: string;
  name: string;
  username: string;
  role: Role;
  avatarUrl: string | null;
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      username: true,
      role: true,
      active: true,
      avatarUrl: true,
    },
  });
  if (!user || !user.active) return null;

  return {
    id: user.id,
    name: user.name,
    username: user.username ?? "",
    role: normalizeRole(user.role),
    avatarUrl: user.avatarUrl ?? null,
  };
});

/** Redirects to /login when signed out, and to /dashboard when the role is not allowed. */
export async function requireUser(...allowed: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (allowed.length > 0 && !allowed.includes(user.role)) redirect("/dashboard");
  return user;
}
