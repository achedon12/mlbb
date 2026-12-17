/**
 * Serialises data for a `<script type="application/ld+json">`. `JSON.stringify`
 * alone does not protect: a value containing `</script>` would close the tag
 * and allow injection.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
