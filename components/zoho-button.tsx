"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth-client";

function friendlyError(message?: string) {
  if (!message) return "Zoho sign-in failed. Please try again.";
  if (message.includes("signup_disabled")) {
    return "Your Zoho account is not approved. Ask an administrator to add you first.";
  }
  if (message.includes("email_domain_not_allowed")) {
    return "This email domain is not allowed to sign in.";
  }
  if (message.includes("account_not_linked")) {
    return "This Zoho account is not linked to an existing user.";
  }
  return message;
}

export function ZohoButton() {
  const searchParams = useSearchParams();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(() => {
    const code = searchParams.get("error");
    return code ? friendlyError(code) : null;
  });

  async function handleClick() {
    setBusy(true);
    setError(null);
    try {
      const result = await authClient.signIn.social({
        provider: "zoho",
        callbackURL: "/",
        errorCallbackURL: "/login",
      });
      if (result.error) {
        setError(friendlyError(result.error.message));
        setBusy(false);
      }
    } catch (caught) {
      setError(friendlyError(caught instanceof Error ? caught.message : undefined));
      setBusy(false);
    }
  }

  return (
    <>
      {error ? <div className="err">{error}</div> : null}
      <button
        type="button"
        className="btn bts"
        style={{ width: "100%" }}
        onClick={handleClick}
        disabled={busy}
      >
        {busy ? "Signing in…" : "Sign in with Zoho"}
      </button>
      <div
        aria-hidden="true"
        style={{
          display: "flex",
          alignItems: "center",
          gap: ".6rem",
          margin: ".9rem 0 .3rem",
          color: "var(--tm)",
          fontSize: 12,
        }}
      >
        <span style={{ flex: 1, height: 1, background: "var(--bd)" }} />
        <span>or</span>
        <span style={{ flex: 1, height: 1, background: "var(--bd)" }} />
      </div>
    </>
  );
}
