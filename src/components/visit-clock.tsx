"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { touchVisit } from "@/lib/since-visit";

/** Stored for `SinceLastVisit`. One local storage write per page; nothing is sent. */
export function VisitClock() {
  const path = usePathname();
  useEffect(() => {
    touchVisit();
  }, [path]);
  return null;
}
