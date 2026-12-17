/**
 * Answers in the shape of Matomo's Reporting API (format=json), with made-up
 * figures. Shared by the unit tests and by the mock server of the admin's
 * browser tests. Never recorded from the real instance.
 */

const DAY = 86_400_000;
const daysOf = (date) => {
  const [from, to] = date.split(",").map((d) => Date.parse(`${d}T00:00:00Z`));
  return Array.from({ length: Math.round((to - from) / DAY) + 1 }, (_, i) => new Date(from + i * DAY).toISOString().slice(0, 10));
};
/** A week-shaped, slowly growing number of visits. */
const visitsOf = (day) => 900 + (Math.floor(Date.parse(day) / DAY) % 7) * 60 + (Math.floor(Date.parse(day) / DAY) % 180) * 3;
/** The period before has fewer: its end is further back. */
const scaleOf = (params) => {
  const days = daysOf(params.get("date"));
  return Math.round(days.reduce((n, d) => n + visitsOf(d), 0) / 100);
};
const perDay = (params, row) => Object.fromEntries(daysOf(params.get("date")).map((d) => [d, row(visitsOf(d), d)]));
const share = (n, k) => Math.round((n * k) / 10);

const URLS = [
  ["/fr/heroes/layla", 60, 25],
  ["/fr/tier-list", 55, 20],
  ["/en/heroes/layla/counters", 40, 12],
  ["/fr/mlbbdle", 35, 5],
  ["/en/tools/nickname", 30, 14],
  ["/es/a-very-long-address/that-has-to-break/on-a-narrow-phone/without-widening-the-page", 2, 1],
];

const REPORTS = new Map(Object.entries({
  "VisitsSummary.get": (p) =>
    p.get("period") === "day" && p.get("date") === "today"
      ? { nb_uniq_visitors: 512, nb_visits: 640, nb_actions: 2100, bounce_count: 250, sum_visit_length: 90_000 }
      : perDay(p, (v) => ({
          nb_uniq_visitors: Math.round(v * 0.8),
          nb_users: 0,
          nb_visits: v,
          nb_actions: v * 4,
          max_actions: 80,
          bounce_count: Math.round(v * 0.38),
          sum_visit_length: v * 190,
          bounce_rate: "38%",
          nb_actions_per_visit: 4,
          avg_time_on_site: 190,
        })),
  "VisitFrequency.get": (p) => perDay(p, (v) => ({ nb_visits_returning: Math.round(v * 0.3), nb_actions_returning: v, bounce_rate_returning: "20%" })),
  "Referrers.getReferrerType": (p) => [
    { label: "Search Engines", nb_visits: share(scaleOf(p), 60), referrer_type: 2 },
    { label: "Direct Entry", nb_visits: share(scaleOf(p), 25), referrer_type: 1 },
    { label: "Social Networks", nb_visits: share(scaleOf(p), 9), referrer_type: 7 },
    { label: "Websites", nb_visits: share(scaleOf(p), 6), referrer_type: 3 },
  ],
  "Referrers.getAll": (p) => [
    { label: "Google", nb_visits: share(scaleOf(p), 52) },
    { label: "Bing", nb_visits: share(scaleOf(p), 8) },
    { label: "reddit.com", nb_visits: share(scaleOf(p), 5) },
  ],
  "UserCountry.getCountry": (p) => [
    { label: "Indonesia", nb_visits: share(scaleOf(p), 40), code: "id", logo: "x.png" },
    { label: "France", nb_visits: share(scaleOf(p), 22), code: "fr" },
    { label: "Philippines", nb_visits: share(scaleOf(p), 18), code: "ph" },
    { label: "Unknown", nb_visits: share(scaleOf(p), 2), code: "xx" },
  ],
  "DevicesDetection.getType": (p) => [
    { label: "Smartphone", nb_visits: share(scaleOf(p), 70) },
    { label: "Desktop", nb_visits: share(scaleOf(p), 22) },
    { label: "Phablet", nb_visits: share(scaleOf(p), 5) },
    { label: "Tablet", nb_visits: share(scaleOf(p), 3) },
  ],
  "DevicesDetection.getBrowsers": (p) => [
    { label: "Chrome Mobile", nb_visits: share(scaleOf(p), 55) },
    { label: "Mobile Safari", nb_visits: share(scaleOf(p), 20) },
  ],
  "Actions.getPageUrls": (p) =>
    URLS.map(([path, k]) => ({ label: path, url: `https://mlbbdex.com${path}`, nb_visits: share(scaleOf(p), k), nb_hits: share(scaleOf(p), k * 1.4), exit_nb_visits: share(scaleOf(p), k * 0.4), sum_time_spent: share(scaleOf(p), k * 60) })),
  "Actions.getEntryPageUrls": (p) => URLS.map(([path, , k]) => ({ label: path, url: `https://mlbbdex.com${path}`, entry_nb_visits: share(scaleOf(p), k), entry_bounce_count: share(scaleOf(p), k * 0.5) })),
  "Actions.getSiteSearchKeywords": () => [
    { label: "layla", nb_visits: 80, nb_hits: 95 },
    { label: "free skin", nb_visits: 40, nb_hits: 44 },
  ],
  "Actions.getSiteSearchNoResultKeywords": () => [{ label: "magic chess", nb_visits: "12", nb_hits: "13" }],
  "Events.getCategory": (p) => [
    { label: "Daily game", nb_visits: 300, nb_events: share(scaleOf(p), 50), subtable: [{ label: "Game start", nb_events: share(scaleOf(p), 30) }, { label: "Game end", nb_events: share(scaleOf(p), 20) }] },
    { label: "Quiz", nb_visits: 100, nb_events: share(scaleOf(p), 12), subtable: [{ label: "Finish", nb_events: share(scaleOf(p), 12) }] },
    { label: "Favourites", nb_visits: 90, nb_events: share(scaleOf(p), 9), subtable: [{ label: "Add", nb_events: share(scaleOf(p), 8) }, { label: "Remove", nb_events: share(scaleOf(p), 1) }] },
  ],
  "Goals.getGoals": () => [
    { idsite: "13", idgoal: "1", name: "Joined the Discord server", match_attribute: "event_action" },
    { idsite: "13", idgoal: "2", name: "Finished a game", match_attribute: "event_action" },
  ],
  "Goals.get": (p) => ({ nb_conversions: share(scaleOf(p), Number(p.get("idGoal")) * 4), nb_visits_converted: 3, revenue: 0, conversion_rate: "1%" }),
  "Actions.get": (p) => perDay(p, (v) => ({ nb_pageviews: v * 6, nb_uniq_pageviews: v * 5 })),
  "Events.getAction": (p) => [
    { label: "heroes", nb_events: share(scaleOf(p), 40), subtable: [{ label: "200", nb_events: share(scaleOf(p), 38) }, { label: "404", nb_events: share(scaleOf(p), 2) }] },
    { label: "patches", nb_events: share(scaleOf(p), 10), subtable: [{ label: "200", nb_events: share(scaleOf(p), 10) }] },
  ],
  "Live.getCounters": () => [{ visits: "18", actions: "64", visitors: "17", visitsConverted: "2" }],
}));

/** One report, from its query string. */
export function matomoReport(query) {
  const params = new URLSearchParams(query);
  const report = REPORTS.get(params.get("method"));
  return typeof report === "function" ? report(params) : { result: "error", message: `The method '${params.get("method")}' does not exist.` };
}

/** The answer to a bulk request's body. `refuses` names the sites the token cannot see. */
export function matomoAnswer(body, { token, sites }) {
  const form = new URLSearchParams(body);
  const queries = [...form].filter(([name]) => /^urls\[\d+\]$/.test(name)).map(([, value]) => value);
  return queries.map((query) => {
    const site = new URLSearchParams(query).get("idSite");
    if (form.get("token_auth") !== token || !sites.includes(site)) {
      return { result: "error", message: "You can't access this resource as it requires 'view' access for the website id." };
    }
    return matomoReport(query);
  });
}
