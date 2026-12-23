"use client";

import Link from "next/link";
import { useState } from "react";
import s from "./landing.module.css";

/**
 * INTEGRATION POINT: sign-in. There are no accounts yet, so both of these open the dashboard, which saves in this
 * browser. Once Supabase is connected they become the sign-up and log-in pages, and Google gets its own handler.
 */
export const SIGN_UP = "/dashboard";
export const LOG_IN = "/dashboard";

export function Entry() {
  const [asked, setAsked] = useState(false);
  return (
    <div>
      <div className={s.entry}>
        <Link href={SIGN_UP} className={`${s.button} ${s.solid}`}><i />Get started</Link>
        <button type="button" className={`${s.button} ${s.glass}`} onClick={() => setAsked(true)}><GoogleMark />Continue with Google</button>
      </div>
      <p role="status" className={s.note}>{asked && "Google sign-in isn't connected yet. Get started works without it."}</p>
    </div>
  );
}

/** Google's own colours and shape, as its sign-in rules ask. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden>
      <path fill="#4285F4" d="M45.1 24.5c0-1.6-.1-3.1-.4-4.5H24v8.5h11.8c-.5 2.8-2 5.1-4.4 6.7v5.500h7.1c4.200-3.800 6.600-9.500 6.600-16.200z" />
      <path fill="#34A853" d="M24 46c5.900 0 10.900-2 14.500-5.300l-7.100-5.500c-2 1.300-4.500 2.100-7.400 2.100-5.700 0-10.600-3.900-12.300-9.100H4.400v5.700C8 41.100 15.400 46 24 46z" />
      <path fill="#FBBC05" d="M11.700 28.200c-.4-1.300-.7-2.700-.7-4.200s.3-2.900.7-4.200v-5.700H4.400C2.900 17.100 2 20.400 2 24s.9 6.900 2.400 9.900z" />
      <path fill="#EA4335" d="M24 10.700c3.200 0 6.100 1.100 8.400 3.300l6.300-6.300C34.900 4.100 29.900 2 24 2 15.400 2 8 6.900 4.400 14.100l7.300 5.700c1.700-5.200 6.600-9.100 12.300-9.100z" />
    </svg>
  );
}
