"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/lib/auth";
import { logOut, sync } from "@/lib/cloud";
import { confirm } from "@/lib/ui";

const STATUS = {
  saved: "Everything is saved to your account.",
  saving: "Saving…",
  offline: "Waiting for a connection. Your changes are kept in this browser until then.",
  refused: "Some changes aren't reaching your account. Export a backup below to be safe.",
};

export async function askToLogOut(evenIfUnsent = false) {
  const problem = await logOut(evenIfUnsent);
  if (problem === "failed") toast.error("Couldn't log out", { description: "Check your connection and try again." });
  if (problem === "unsent") {
    confirm({
      title: "Log out and lose changes?", label: "Log out anyway",
      body: "Your latest changes haven't reached your account yet. Logging out now removes them from this browser.",
      run: () => askToLogOut(true),
    });
  }
}

export function Account() {
  const status = sync.use();
  const [email, setEmail] = useState("");
  useEffect(() => { supabase().auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? "")); }, []);
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="truncate font-medium">{email || "\u00a0"}</p>
        <p role="status" className="text-[13px] text-muted-foreground">{STATUS[status]}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="ghost"><Link href="/reset">Change password</Link></Button>
        <Button type="button" variant="outline" onClick={() => askToLogOut()}><LogOut />Log out</Button>
      </div>
    </div>
  );
}
