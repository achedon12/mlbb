import { llmsIndex } from "@/lib/llms";

/** https://llmstxt.org; text built in `src/lib/llms.ts`. */
export const dynamic = "force-static";

export function GET() {
  return new Response(llmsIndex(), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
