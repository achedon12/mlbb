/** Runs `readme-poster.tsx` through jiti, since it uses TSX and the `@/` alias plain Node cannot resolve. */
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url, {
  alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) },
  jsx: { runtime: "automatic", importSource: "react" },
});

const entry = process.argv[2] ?? "./readme-poster.tsx";
await jiti.import(new URL(entry, import.meta.url).href);
