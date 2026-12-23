"use client";

import Link from "next/link";
import { useState } from "react";
import { GoogleMark } from "@/components/auth/google-mark";
import { connected } from "@/lib/config";
import s from "./landing.module.css";

// Without Supabase there are no accounts, so both open the app, which then saves in this browser.
export const SIGN_UP = connected ? "/signup" : "/dashboard";
export const LOG_IN = connected ? "/login" : "/dashboard";

export function Entry() {
  const [note, setNote] = useState("");
  const google = async () => {
    if (!connected) return setNote("Google sign-in isn't connected yet. Get started works without it.");
    setNote("Opening Google…");
    // Loaded on demand, so visitors who are only looking don't download it.
    const auth = await import("@/lib/auth").catch(() => null);
    setNote(auth ? await auth.continueWithGoogle("/dashboard") : "That didn't load. Check your connection and try again.");
  };
  return (
    <div>
      <div className={s.entry}>
        <Link href={SIGN_UP} className={`${s.button} ${s.solid}`}><i />Get started</Link>
        <button type="button" className={`${s.button} ${s.glass}`} onClick={google}><GoogleMark />Continue with Google</button>
      </div>
      <p role="status" className={s.note}>{note}</p>
    </div>
  );
}
