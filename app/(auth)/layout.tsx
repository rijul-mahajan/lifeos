import Link from "next/link";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <header className="flex h-16 items-center sm:px-4"><Link href="/" aria-label="LifeOS, back to the front page" className="rounded-lg py-2"><Logo /></Link></header>
      <main className="mx-auto w-full max-w-[360px] flex-1 animate-rise pt-[clamp(1.5rem,12dvh,8rem)] pb-16">{children}</main>
    </div>
  );
}
