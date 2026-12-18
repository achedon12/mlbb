import type { Locale } from "@/i18n/config";
import { allHeroes } from "@/lib/data";
import { HERO_CACHE } from "@/lib/offline-heroes";
import { classesChip } from "@/components/chip";

/**
 * Filled by an inline script, not by React: the worker serves this page
 * offline, when the page's own scripts may not be cached. React leaves the
 * content of a `dangerouslySetInnerHTML` element alone on hydration.
 */
const FILL = `(function () {
  var box = document.getElementById("offline-heroes");
  if (!box || !window.caches) return;
  var names = JSON.parse(box.getAttribute("data-names"));
  var locale = box.getAttribute("data-locale");
  caches.open(${JSON.stringify(HERO_CACHE)}).then(function (cache) { return cache.keys(); }).then(function (keys) {
    var paths = {};
    keys.forEach(function (request) {
      var m = new URL(request.url).pathname.match(/^\\/([a-z]{2,3})\\/heroes\\/([a-z0-9-]+)\\/?$/);
      if (m && names[m[2]] && (!paths[m[2]] || m[1] === locale)) paths[m[2]] = m[0];
    });
    var slugs = Object.keys(paths).sort(function (a, b) { return names[a].localeCompare(names[b]); });
    if (!slugs.length) return;
    var title = document.createElement("h2");
    title.className = "font-heading text-lg font-bold text-chalk-100";
    title.textContent = box.getAttribute("data-label");
    var list = document.createElement("ul");
    list.className = "mt-3 flex flex-wrap gap-2";
    slugs.forEach(function (slug) {
      var link = document.createElement("a");
      link.href = paths[slug];
      link.className = box.getAttribute("data-chip");
      link.textContent = names[slug];
      var item = document.createElement("li");
      item.appendChild(link);
      list.appendChild(item);
    });
    box.appendChild(title);
    box.appendChild(list);
  }).catch(function () {});
})();`;

/** The hero pages this device can open offline, read from the worker's cache. */
export function OfflineHeroes({ locale, label }: { locale: Locale; label: string }) {
  const names = Object.fromEntries(allHeroes.map((h) => [h.slug, h.name]));
  return (
    <>
      <div
        id="offline-heroes"
        className="mt-8 empty:hidden"
        data-locale={locale}
        data-label={label}
        data-chip={classesChip(false)}
        data-names={JSON.stringify(names)}
        dangerouslySetInnerHTML={{ __html: "" }}
      />
      <script dangerouslySetInnerHTML={{ __html: FILL }} />
    </>
  );
}
