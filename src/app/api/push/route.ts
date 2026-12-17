import { NextResponse } from "next/server";
import { configPush } from "@/lib/push-server";

/** Read at runtime, not `NEXT_PUBLIC_…`: keys are set on the server without a rebuild. `null` disables the feature. */
export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ key: configPush()?.publicKey ?? null }, { headers: { "Cache-Control": "no-store" } });
}
