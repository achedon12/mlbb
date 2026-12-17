/**
 * Keeps downloaded visuals in step with the wiki, which often replaces an artwork under the same name
 * (low-res or pre-release first). The manifest records each file's wiki SHA-1; a change triggers a download.
 */

/**
 * `download` (missing or replaced), `keep`, or `verify` for a file the manifest does not know: refetched
 * and compared by content (`differentImages`) so re-encoding does not rewrite a thousand files.
 */
export function refreshDecision({ exists, recorded, current }) {
  if (!exists) return "download";
  if (!current?.sha1) return "keep";
  if (!recorded?.sha1) return "verify";
  if (recorded.sha1 !== current.sha1 || (recorded.file && current.file && recorded.file !== current.file)) {
    return "download";
  }
  return "keep";
}

/**
 * Also records the original size, since the local copy is scaled down (`isPublishedArtwork`). Null without
 * a fingerprint (API icons).
 */
export function manifestRecord(current) {
  if (!current?.sha1) return null;
  const record = { file: current.file, sha1: current.sha1, timestamp: current.timestamp ?? null };
  if (current.width && current.height) Object.assign(record, { width: current.width, height: current.height });
  return record;
}

/** Same wiki version gains the original size; anything else leaves the entry alone. */
export function refreshedRecord(recorded, current) {
  const next = manifestRecord(current);
  if (!recorded || !next || recorded.sha1 !== next.sha1 || (recorded.file && recorded.file !== next.file)) return recorded;
  return { ...recorded, ...next };
}

/** Side of the thumbnails compared, and the mean gap (0–255) above which two pictures differ. */
const SIDE = 32;
const THRESHOLD = 6;

/**
 * Mean absolute gap of small greyscale thumbnails, 0 to 255. Re-encoding stays under 2; a new version
 * lands well above 10.
 */
export async function pictureGap(a, b) {
  const sharp = (await import("sharp")).default;
  const thumb = (data) =>
    sharp(data).resize(SIDE, SIDE, { fit: "fill" }).greyscale().raw().toBuffer();
  const [x, y] = await Promise.all([thumb(a), thumb(b)]);
  let total = 0;
  for (let i = 0; i < x.length; i += 1) total += Math.abs(x[i] - y[i]);
  return total / x.length;
}

/** Whether two encoded pictures show a different image (see `pictureGap`). */
export async function differentImages(a, b, threshold = THRESHOLD) {
  return (await pictureGap(a, b)) > threshold;
}
