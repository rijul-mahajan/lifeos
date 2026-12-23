import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { connected, safeNext, SUPABASE_KEY, SUPABASE_URL } from "@/lib/config";

const GIVE_UP = 5000;

/** Keeps sessions fresh, sends signed-out visitors to the login page, and signed-in ones past it. */
export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const inApp = pathname.startsWith("/dashboard");
  if (!connected) return inApp ? NextResponse.next() : NextResponse.redirect(new URL("/dashboard", request.url));

  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookies, headers) {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });
  // Checks the signature. Never decide this from getSession, which believes whatever the cookie says.
  // An expired session has to be renewed first, which can hang for half a minute when Supabase is down.
  const { data, error } = await Promise.race([
    supabase.auth.getClaims(),
    new Promise<{ data: null; error: "slow" }>((done) => { setTimeout(done, GIVE_UP, { data: null, error: "slow" }); }),
  ]);
  const signedIn = !!data?.claims;

  const goTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    redirect.headers.set("Cache-Control", "private, no-store");
    return redirect;
  };
  if (signedIn) return inApp || pathname === "/reset" ? response : goTo(safeNext(searchParams.get("next")));
  // Supabase is unreachable. The page itself holds nothing private, and the app can show this browser's copy.
  if (inApp && (error === "slow" || isAuthRetryableFetchError(error))) return response;
  if (inApp) return goTo(`/login?next=${encodeURIComponent(pathname + search)}`);
  if (pathname === "/reset") return goTo("/forgot?problem=link");
  return response;
}

export const config = { matcher: ["/dashboard/:path*", "/login", "/signup", "/forgot", "/reset"] };
