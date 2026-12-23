import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connected, safeNext, SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";

/** Where Google and the links in emails come back to. Turns their one-time code into a session. */
export async function GET(request: Request) {
  if (!connected) redirect("/dashboard");
  const params = new URL(request.url).searchParams;
  const next = safeNext(params.get("next"));
  const code = params.get("code"), token_hash = params.get("token_hash"), type = params.get("type") as EmailOtpType | null;
  const jar = await cookies();
  const { auth } = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: { getAll: () => jar.getAll(), setAll: (all) => all.forEach(({ name, value, options }) => jar.set(name, value, options)) },
  });
  const { error } = token_hash && type ? await auth.verifyOtp({ token_hash, type })
    : code ? await auth.exchangeCodeForSession(code)
    : { error: params.get("error") ?? "missing" };
  if (!error) redirect(next);
  const problem = error === "access_denied" && !params.get("error_code")?.startsWith("otp") ? "cancelled" : "link";
  redirect(next === "/reset" ? `/forgot?problem=${problem}` : `/login?problem=${problem}`);
}
