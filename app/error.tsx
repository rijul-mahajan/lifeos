"use client";

import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";

/** Shown when a page breaks. The app's memory outlives the page, so a backup can still be taken from it. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const download = async () => {
    const { backup } = await import("@/lib/store"); // Loaded here, because this page is part of the front page too.
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup(), null, 2)], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "lifeos-backup.json" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm place-content-center justify-items-center gap-2 px-4 text-center">
      <LogoMark className="mb-3 size-9" />
      <h1 className="text-xl font-semibold tracking-[-0.02em]">Something went wrong here</h1>
      <p className="text-soft">What you've saved is still there. Try again, and if it keeps happening, download a backup.</p>
      <div className="mt-4 flex gap-2">
        <Button type="button" variant="outline" onClick={download}>Download backup</Button>
        <Button type="button" variant="default" onClick={reset}>Try again</Button>
      </div>
    </main>
  );
}
