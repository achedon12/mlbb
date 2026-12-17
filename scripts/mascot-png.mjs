/**
 * PNG exports of the mascot poses for the brand kit: natural size and a 512 × 512 square (avatar, emoji).
 * The PNGs are committed: rerun only when a pose changes.
 */
import sharp from "sharp";

const POSES = ["salut", "reflexion", "idee", "surpris", "victoire", "carte"];
const SQUARE = 512;
const INNER = 448;
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

for (const pose of POSES) {
  const source = `public/mascot/dex-${pose}.webp`;
  await sharp(source).png({ compressionLevel: 9 }).toFile(`public/mascot/dex-${pose}.png`);
  const drawing = await sharp(source)
    .resize({ width: INNER, height: INNER, fit: "contain", background: CLEAR, kernel: "lanczos3" })
    .png()
    .toBuffer();
  await sharp({ create: { width: SQUARE, height: SQUARE, channels: 4, background: CLEAR } })
    .composite([{ input: drawing, gravity: "center" }])
    .png({ compressionLevel: 9 })
    .toFile(`public/mascot/dex-${pose}-square.png`);
  console.log(`dex-${pose}.png, dex-${pose}-square.png`);
}
