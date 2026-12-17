/**
 * Copies the Tesseract worker, cores and English model into `public/ocr/` so the estimator needs no
 * third-party host and screenshots never leave the browser. Runs before `dev` and `build`.
 */
import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const root = (name) => dirname(require.resolve(`${name}/package.json`));
const out = "public/ocr";

const files = [
  [join(root("tesseract.js"), "dist/worker.min.js"), "worker.min.js"],
  ...["lstm", "simd-lstm", "relaxedsimd-lstm"].map((v) => [
    join(root("tesseract.js-core"), `tesseract-core-${v}.wasm.js`),
    `core/tesseract-core-${v}.wasm.js`,
  ]),
  [join(root("@tesseract.js-data/eng"), "4.0.0_best_int/eng.traineddata.gz"), "lang/eng.traineddata.gz"],
];

for (const [from, to] of files) {
  await mkdir(dirname(join(out, to)), { recursive: true });
  await copyFile(from, join(out, to));
}
console.log(`OCR assets copied to ${out}/ (${files.length} files)`);
