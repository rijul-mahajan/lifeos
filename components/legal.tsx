import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { CONTACT } from "@/lib/config";

const LINK = "font-medium text-foreground underline underline-offset-4";

/** The privacy policy and the terms. Change the date whenever the words change. */
export function Legal({ title, updated, children }: { title: string; updated: string; children: ReactNode }) {
  return (
    <div className="px-4 pb-20">
      <header className="flex h-16 items-center sm:px-4"><Link href="/" aria-label="LifeOS, back to the front page" className="rounded-lg py-2"><Logo /></Link></header>
      <main className="mx-auto max-w-[640px] pt-10 leading-relaxed text-soft [&_h2]:mt-9 [&_h2]:mb-2 [&_h2]:text-[17px] [&_h2]:font-semibold [&_h2]:tracking-[-0.01em] [&_h2]:text-foreground [&_li]:mt-1.5 [&_p+p]:mt-3 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-5">
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-foreground">{title}</h1>
        <p className="mt-2 mb-8 text-[13px] text-muted-foreground">Last updated {updated}</p>
        {children}
        <nav aria-label="Legal" className="mt-12 flex gap-6 border-t pt-5 text-[13px]"><Link href="/privacy" className={LINK}>Privacy Policy</Link><Link href="/terms" className={LINK}>Terms of Service</Link></nav>
      </main>
    </div>
  );
}

export const Contact = () => CONTACT
  ? <a href={`mailto:${CONTACT}`} className={LINK}>{CONTACT}</a>
  : <>the developer email address Google shows when you choose the app’s name on its sign-in screen</>;
