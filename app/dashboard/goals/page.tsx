import { Suspense } from "react";
import { SpacesView } from "@/components/spaces/spaces-view";

export const metadata = { title: "Goals" };

export default function Page() {
  return <Suspense><SpacesView kind="goal" /></Suspense>;
}
