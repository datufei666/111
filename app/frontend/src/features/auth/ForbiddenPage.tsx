"use client";

import { useSearchParams } from "next/navigation";
import { ForbiddenView } from "@/components/ForbiddenView";

export function ForbiddenPage() {
  const searchParams = useSearchParams();
  return <ForbiddenView need={searchParams.get("need") ?? undefined} from={searchParams.get("from") ?? undefined} />;
}
