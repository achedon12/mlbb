import { NextResponse } from "next/server";
import { supportLinks } from "@/lib/support";

/** Read at request time: changing the `.env` and recreating the container applies it without a rebuild. */
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ links: supportLinks() }, { headers: { "Cache-Control": "private, max-age=300" } });
}
