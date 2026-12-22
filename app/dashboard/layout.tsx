import { Shell } from "@/components/layout/shell";

// INTEGRATION POINT: sign-in. Data currently lives only in this browser, so there is
// nothing to protect yet. When a cloud database is added, check the session here and
// redirect signed-out visitors before rendering <Shell>.
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <Shell>{children}</Shell>;
}
