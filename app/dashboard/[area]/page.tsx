import { Suspense } from "react";
import { AreaView } from "@/components/areas/area-view";
import { AREA_IDS, AREAS } from "@/lib/areas";
import type { AreaId } from "@/lib/types";

// Career and Goals have pages of their own, which come first.
export const dynamicParams = false;
export const generateStaticParams = () => AREA_IDS.filter((area) => area !== "career" && area !== "goals").map((area) => ({ area }));

type Props = { params: Promise<{ area: string }> };
export const generateMetadata = async ({ params }: Props) => ({ title: AREAS[(await params).area as AreaId]?.title });

export default async function Page({ params }: Props) {
  return <Suspense><AreaView area={(await params).area as AreaId} /></Suspense>;
}
