import { llmsFull } from "@/lib/llms";

/** Built in `src/lib/llms.ts`. */
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsFull(), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
