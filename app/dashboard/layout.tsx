import { Shell } from "@/components/layout/shell";

// proxy.ts lets only signed-in people through. These pages hold no personal data themselves: it's fetched in the
// browser, where row-level security decides what each person can read.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
