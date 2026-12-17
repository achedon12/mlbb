/**
 * Web app icons (favicon, PWA, maskable, monochrome, shortcuts) drawn from `public/brand/`.
 * The PNGs are committed: rerun only when the brand changes.
 */
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import sharp from "sharp";

const NIGHT = "#0b1020";
const GOLD = "#f5c451";
const inner = (svg) => svg.trim().replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
const tile = await readFile("public/brand/icon.svg", "utf8");
/** The crystal in its crest, drawn on the 44 0 112 200 box. */
const mark = inner(await readFile("public/brand/emblem-small.svg", "utf8"));
const MARK_BOX = "44 0 112 200";

const anyIcon = tile;

/** Full bleed: launchers crop to a circle, a squircle or a rounded square. */
const maskableIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${NIGHT}"/>
  <svg x="172" y="106" width="168" height="300" viewBox="${MARK_BOX}">${mark}</svg>
</svg>`;

/** Themed icons: Android tints the alpha channel only, inside the 66% safe zone. */
const monochromeIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <svg x="189" y="136" width="134" height="240" viewBox="${MARK_BOX}">${mark}</svg>
</svg>`;

/** Lucide glyphs (ISC license), read from the package the site already uses. */
async function glyph(name) {
  const { __iconData } = await import(`lucide-react/dist/esm/icons/${name}.mjs`);
  return __iconData.node
    .map(([tag, attributes]) => {
      const attrs = Object.entries(attributes)
        .filter(([key]) => key !== "key")
        .map(([key, value]) => `${key}="${value}"`)
        .join(" ");
      return `<${tag} ${attrs}/>`;
    })
    .join("");
}

/** A shortcut: the gold glyph centred in the safe zone of a night tile. */
async function shortcutIcon(name) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">
  <rect width="96" height="96" fill="${NIGHT}"/>
  <g transform="translate(24 24) scale(2)" fill="none" stroke="${GOLD}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${await glyph(name)}</g>
</svg>`;
}

/** Same names as `SHORTCUTS` in `src/app/manifest.ts`. */
const SHORTCUTS = { "tier-list": "trophy", heroes: "users", mlbbdle: "puzzle", builds: "hammer" };

async function render(svg, size, file) {
  await mkdir(dirname(file), { recursive: true });
  const image = sharp(Buffer.from(svg), { density: 384 }).resize(size, size);
  await writeFile(file, await image.png({ compressionLevel: 9 }).toBuffer());
  console.log(`  ${file}`);
}

for (const size of [192, 512]) {
  await render(anyIcon, size, `public/icons/icon-${size}.png`);
  await render(maskableIcon, size, `public/icons/maskable-${size}.png`);
}
await render(monochromeIcon, 512, "public/icons/monochrome-512.png");
await render(anyIcon, 180, "src/app/apple-icon.png");
await copyFile("public/brand/icon.svg", "src/app/icon.svg");
for (const [name, icon] of Object.entries(SHORTCUTS)) {
  const svg = await shortcutIcon(icon);
  for (const size of [96, 192]) await render(svg, size, `public/icons/shortcuts/${name}-${size}.png`);
}
console.log("Icons written.");
