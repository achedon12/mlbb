import { asJpeg } from "@/lib/og/assets";
import { homeCard } from "@/lib/og/cards";
import { site } from "@/lib/site";

export const alt = site.title;
export const size = { width: 1200, height: 630 };
// JPEG: a fraction of the PNG's weight (`asJpeg`).
export const contentType = "image/jpeg";

/** For addresses without a language (feeds, manifest, old links); pages use their own or their language's card. */
export default async function Image() {
  return asJpeg(await homeCard("en"));
}
