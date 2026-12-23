import { Suspense } from "react";
import { HelpView } from "@/components/help/help-view";

export const metadata = { title: "Help" };

export default function Page() {
  return <Suspense><HelpView /></Suspense>;
}
