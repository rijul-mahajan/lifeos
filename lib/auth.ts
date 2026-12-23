import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_KEY, SUPABASE_URL } from "./config";

/** The browser's connection to Supabase. Always the same one. */
export const supabase = () => createBrowserClient(SUPABASE_URL, SUPABASE_KEY);

/** Where links in emails and Google send people back to. */
export const callback = (next: string) => `${location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don't match. If you signed up with Google, use that button instead.",
  user_already_exists: "There's already an account with this email. Log in instead.",
  email_exists: "There's already an account with this email. Log in instead.",
  email_address_invalid: "That email address doesn't look right.",
  validation_failed: "That email address doesn't look right.",
  weak_password: "That password is too easy to guess. Try a longer one, or a few unrelated words.",
  same_password: "That's already your password. Choose a different one.",
  signup_disabled: "New accounts are closed at the moment.",
  over_email_send_rate_limit: "Too many emails were sent. Wait a while, then try again.",
  over_request_rate_limit: "Too many tries. Wait a few minutes, then try again.",
  email_address_not_authorized: "We can't send email to that address yet. Continue with Google instead.",
  session_not_found: "That link has expired. Ask for a new one.",
};

/** What went wrong, in words someone can act on. */
export function explain(error: { code?: string; status?: number; message: string }) {
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  if (!error.status || error.status >= 500) return "We couldn't reach your account. Check your connection and try again.";
  console.error(error);
  return "That didn't work. Please try again.";
}

/** Leaves for Google. Returns only if that wasn't possible, with the reason. */
export async function continueWithGoogle(next: string): Promise<string> {
  // Supabase answers with a bare error page when Google isn't switched on, so ask first.
  const settings = await fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY } })
    .then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (settings && !settings.external?.google) return "Google sign-in isn't switched on yet. Use your email for now.";
  const { error } = await supabase().auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback(next) } });
  return error ? explain(error) : settings ? new Promise(() => {}) : "We couldn't reach your account. Check your connection and try again.";
}
