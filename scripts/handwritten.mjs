/** Front matter `handwritten: true` makes `translate-articles.mjs` leave that translation alone. */
export function isHandWritten(raw) {
  const header = String(raw).match(/^---\r?\n([\s\S]*?)\r?\n---/);
  return Boolean(header && /^handwritten:\s*["']?true["']?\s*$/m.test(header[1]));
}
