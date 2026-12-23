"use client";

import { Eye, EyeOff, LoaderCircle, MailCheck } from "lucide-react";
import Link from "next/link";
import { type ComponentProps, type FormEvent, type ReactNode, useState } from "react";
import { FormField } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";
import { callback, continueWithGoogle, explain, supabase } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { GoogleMark } from "./google-mark";

const SHORTEST = 8;
const LONGEST = 72; // Supabase's limit.
const LINK = "font-medium text-foreground underline-offset-4 hover:underline";

const PROBLEMS: Record<string, string> = {
  expired: "You've been logged out. Log in to carry on where you were.",
  cancelled: "Google sign-in was cancelled. Nothing was changed.",
  link: "That link has expired, was already used, or belongs to another browser. If you were confirming your email, try logging in.",
};
const RESET_LINK = "That link has expired, was already used, or belongs to another browser. Ask for a new one below, and open it here.";

/** Runs one request at a time and holds what went wrong. A whole new page follows success, so it stays busy then. */
function useSubmit(problem = "") {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(problem);
  const run = async (work: () => Promise<string | void>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    const wrong = await work();
    if (wrong === undefined) return;
    setError(wrong);
    setBusy(false);
  };
  return { busy, error, run, done: () => setBusy(false) };
}

function Heading({ title, children }: { title: string; children: ReactNode }) {
  return <><h1 className="text-2xl leading-tight font-semibold tracking-[-0.03em]">{title}</h1><p className="mt-2 text-soft">{children}</p></>;
}

const Problem = ({ text }: { text: string }) => (
  <div role="alert" className="empty:hidden">
    {/* Being logged out is news, not a mistake. */}
    {text && <p className={cn("rounded-lg px-3 py-2.5 text-[13px]", text === PROBLEMS.expired ? "bg-muted text-soft" : "bg-destructive/10 text-destructive")}>{text}</p>}
  </div>
);

function Submit({ busy, children }: { busy: boolean; children: ReactNode }) {
  return <Button type="submit" variant="default" size="lg" className="w-full" aria-disabled={busy}>{busy && <LoaderCircle aria-hidden className="animate-spin" />}{children}</Button>;
}

const EmailField = (props: ComponentProps<typeof Input>) => (
  <FormField label="Email">{(p) => <Input {...p} {...props} type="email" name="email" autoComplete="email" required maxLength={254} className="h-10" />}</FormField>
);

function PasswordField({ label = "Password", fresh }: { label?: string; fresh?: boolean }) {
  const [shown, setShown] = useState(false);
  return (
    <FormField label={label} hint={fresh ? `At least ${SHORTEST} characters.` : undefined}>
      {(p) => (
        <InputGroup className="h-10">
          <InputGroupInput {...p} type={shown ? "text" : "password"} name="password" required minLength={fresh ? SHORTEST : undefined} maxLength={LONGEST} autoComplete={fresh ? "new-password" : "current-password"} autoCapitalize="none" spellCheck={false} />
          <InputGroupAddon align="inline-end">
            <InputGroupButton type="button" size="icon-sm" aria-label="Show password" aria-pressed={shown} onClick={() => setShown(!shown)}>{shown ? <EyeOff /> : <Eye />}</InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      )}
    </FormField>
  );
}

const read = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const data = new FormData(e.currentTarget);
  return { email: String(data.get("email") ?? "").trim(), password: String(data.get("password") ?? "") };
};

/** Log in and sign up. */
export function EnterForm({ mode, next, problem }: { mode: "login" | "signup"; next: string; problem?: string }) {
  const joining = mode === "signup";
  const { busy, error, run, done } = useSubmit(PROBLEMS[problem ?? ""]);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  // A full page load, so nothing remembered from before logging in is shown.
  const enter = () => location.replace(next);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    const { password } = read(e);
    const address = email.trim();
    run(async () => {
      const { auth } = supabase();
      if (joining) {
        const { data, error } = await auth.signUp({ email: address, password, options: { emailRedirectTo: callback(next) } });
        if (error) return explain(error);
        if (data.session) return enter();
      } else {
        const { error } = await auth.signInWithPassword({ email: address, password });
        if (!error) return enter();
        if (error.code !== "email_not_confirmed") return explain(error);
        const again = await auth.resend({ type: "signup", email: address, options: { emailRedirectTo: callback(next) } });
        if (again.error) return "Your email isn't confirmed yet. Open the link we sent you, then log in.";
      }
      setSent(true);
      done();
    });
  };

  if (sent) {
    return (
      <Sent title="Check your email" onBack={() => setSent(false)}>
        We've sent a link to <strong className="font-medium text-foreground">{email.trim()}</strong>. Open it in this browser to confirm your address and go straight in. Nothing there? Look in spam. If you already have an account, just log in.
      </Sent>
    );
  }
  const query = next === "/dashboard" ? "" : `?next=${encodeURIComponent(next)}`;
  return (
    <>
      <Heading title={joining ? "Create your account" : "Welcome back"}>{joining ? "Your days, on every device you use." : "Log in to pick up where you left off."}</Heading>
      <div className="mt-7 space-y-5">
        <Problem text={error} />
        <Button type="button" variant="outline" size="lg" className="w-full" aria-disabled={busy} onClick={() => run(() => continueWithGoogle(next))}><GoogleMark />Continue with Google</Button>
        <div aria-hidden className="flex items-center gap-3 text-[13px] text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or</div>
        <form onSubmit={submit} className="space-y-5">
          <EmailField value={email} onChange={(e) => setEmail(e.target.value)} />
          <PasswordField key={mode} fresh={joining} />
          <Submit busy={busy}>{joining ? "Create account" : "Log in"}</Submit>
        </form>
        <p className="flex flex-wrap justify-between gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
          {joining ? <span>Already have an account? <Link href={`/login${query}`} className={LINK}>Log in</Link></span>
            : <><span>New here? <Link href={`/signup${query}`} className={LINK}>Create an account</Link></span><Link href="/forgot" className={LINK}>Forgot password?</Link></>}
        </p>
        <p className="border-t pt-4 text-[13px] text-muted-foreground">By continuing, you agree to the <Link href="/terms" className={LINK}>Terms of Service</Link> and <Link href="/privacy" className={LINK}>Privacy Policy</Link>.</p>
      </div>
    </>
  );
}

function Sent({ title, children, onBack }: { title: string; children: ReactNode; onBack: () => void }) {
  return (
    <div role="status">
      <MailCheck aria-hidden strokeWidth={1.6} className="mb-5 size-8 text-brand" />
      <Heading title={title}>{children}</Heading>
      <div className="mt-7 flex gap-2">
        <Button asChild variant="default"><Link href="/login" onClick={onBack}>Log in</Link></Button>
        <Button type="button" variant="ghost" onClick={onBack}>Use another email</Button>
      </div>
    </div>
  );
}

/** Asks for a link to choose a new password. */
export function ForgotForm({ problem }: { problem?: string }) {
  const { busy, error, run, done } = useSubmit(problem ? RESET_LINK : "");
  const [sentTo, setSentTo] = useState("");
  if (sentTo) {
    return <Sent title="Check your email" onBack={() => setSentTo("")}>If <strong className="font-medium text-foreground">{sentTo}</strong> has an account, a link to choose a new password is on its way. Open it in this browser.</Sent>;
  }
  return (
    <>
      <Heading title="Forgot your password?">It happens. We'll email you a link to choose a new one.</Heading>
      <form className="mt-7 space-y-5" onSubmit={(e) => {
        const { email } = read(e);
        run(async () => {
          const { error } = await supabase().auth.resetPasswordForEmail(email, { redirectTo: callback("/reset") });
          if (error) return explain(error);
          setSentTo(email);
          done();
        });
      }}>
        <Problem text={error} />
        <EmailField />
        <Submit busy={busy}>Send the link</Submit>
        <p className="text-[13px] text-muted-foreground">Remembered it? <Link href="/login" className={LINK}>Log in</Link></p>
      </form>
    </>
  );
}

/** For someone who is signed in, by an emailed link or from Settings. */
export function ResetForm() {
  const { busy, error, run } = useSubmit();
  return (
    <>
      <Heading title="Choose a new password">You'll use it with your email the next time you log in.</Heading>
      <form className="mt-7 space-y-5" onSubmit={(e) => {
        const { password } = read(e);
        run(async () => {
          const { error } = await supabase().auth.updateUser({ password });
          if (error) return explain(error);
          location.replace("/dashboard");
        });
      }}>
        <Problem text={error} />
        <PasswordField label="New password" fresh />
        <Submit busy={busy}>Save and continue</Submit>
        <p className="text-[13px] text-muted-foreground"><Link href="/dashboard" className={LINK}>Keep the old one</Link></p>
      </form>
    </>
  );
}
