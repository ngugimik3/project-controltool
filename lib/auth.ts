import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { genericOAuth, username } from "better-auth/plugins";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { baseOptions } from "./auth-config";
import { prisma } from "./prisma";
import { normalizeRole, type Role } from "./roles";

const zohoAccountsUrl = (
  process.env.ZOHO_ACCOUNTS_URL ?? "https://accounts.zoho.eu"
).replace(/\/+$/, "");

const zohoAuthorizationUrl =
  process.env.ZOHO_AUTHORIZATION_URL ?? `${zohoAccountsUrl}/oauth/v2/auth`;
const zohoTokenUrl = process.env.ZOHO_TOKEN_URL ?? `${zohoAccountsUrl}/oauth/v2/token`;
const zohoUserInfoUrl =
  process.env.ZOHO_USERINFO_URL ?? `${zohoAccountsUrl}/oauth/v2/userinfo`;
const zohoRedirectUri = process.env.ZOHO_REDIRECT_URI?.trim() || undefined;
const zohoScopes = (process.env.ZOHO_SCOPES ?? "openid,email,profile")
  .split(/[,\s]+/)
  .map((scope) => scope.trim())
  .filter(Boolean);

export const auth = betterAuth({
  ...baseOptions,
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["zoho"],
    },
  },
  plugins: [
    genericOAuth({
      config: [
        {
          providerId: "zoho",
          clientId: process.env.ZOHO_CLIENT_ID ?? "",
          clientSecret: process.env.ZOHO_CLIENT_SECRET ?? "",
          authorizationUrl: zohoAuthorizationUrl,
          tokenUrl: zohoTokenUrl,
          userInfoUrl: zohoUserInfoUrl,
          scopes: zohoScopes,
          accessType: "offline",
          ...(zohoRedirectUri ? { redirectURI: zohoRedirectUri } : {}),
          getUserInfo: async (tokens) => {
            const res = await fetch(zohoUserInfoUrl, {
              headers: { Authorization: `Zoho-oauthtoken ${tokens.accessToken}` },
            });
            if (!res.ok) {
              console.error(
                "Zoho user info request failed",
                res.status,
                await res.text().catch(() => ""),
              );
              return null;
            }

            const profile = (await res.json()) as Record<string, unknown>;
            const email = String(profile.email ?? profile.Email ?? "");
            if (!email) return null;

            const name =
              String(
                profile.name ??
                  profile.Display_Name ??
                  [profile.given_name ?? profile.First_Name, profile.family_name ?? profile.Last_Name]
                    .filter(Boolean)
                    .join(" "),
              ).trim() || email.split("@")[0];

            return {
              id: String(profile.sub ?? profile.ZUID ?? email),
              email,
              emailVerified: profile.email_verified !== false,
              name,
              image: (profile.picture as string | undefined) ?? undefined,
              createdAt: new Date(),
              updatedAt: new Date(),
            };
          },
        },
      ],
    }),
    username(),
    // nextCookies() must be the last plugin.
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
