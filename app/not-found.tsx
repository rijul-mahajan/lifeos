import Link from "next/link";
import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm place-content-center justify-items-center gap-2 px-4 text-center">
      <LogoMark className="mb-3 size-9" />
      <h1 className="text-xl font-semibold tracking-[-0.02em]">There's nothing at this address</h1>
      <p className="text-soft">It may have moved, or the link has a typo.</p>
      <Button asChild variant="default" className="mt-4"><Link href="/dashboard">Go to the dashboard</Link></Button>
    </main>
  );
}
