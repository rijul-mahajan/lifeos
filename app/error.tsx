"use client";

import { LogoMark } from "@/components/logo";
import { Button } from "@/components/ui/button";

/** Shown when a page breaks. It can't rely on the rest of the app, so it reads the saved data directly. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const download = () => {
    const url = URL.createObjectURL(new Blob([localStorage.getItem("lifeos:state") ?? ""], { type: "application/json" }));
    Object.assign(document.createElement("a"), { href: url, download: "lifeos-backup.json" }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm place-content-center justify-items-center gap-2 px-4 text-center">
      <LogoMark className="mb-3 size-9" />
      <h1 className="text-xl font-semibold tracking-[-0.02em]">Something went wrong here</h1>
      <p className="text-soft">What you've saved is still in this browser. Try again, and if it keeps happening, download a backup.</p>
      <div className="mt-4 flex gap-2">
        <Button type="button" variant="outline" onClick={download}>Download backup</Button>
        <Button type="button" variant="default" onClick={reset}>Try again</Button>
      </div>
    </main>
  );
}
