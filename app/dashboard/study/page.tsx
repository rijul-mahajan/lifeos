import { Suspense } from "react";
import { SpacesView } from "@/components/spaces/spaces-view";

export const metadata = { title: "Study" };

export default function Page() {
  return <Suspense><SpacesView kind="course" /></Suspense>;
}
