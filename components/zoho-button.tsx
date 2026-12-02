"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

export function ZohoButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setBusy(true);
    setError(null);
    try {
      const result = await authClient.signIn.social({
        provider: "zoho",
        callbackURL: "/",
      });
      if (result.error) setError("Zoho sign-in failed.");
    } catch {
      setError("Zoho sign-in failed.");
    } finally {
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
