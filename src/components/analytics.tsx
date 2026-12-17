import Script from "next/script";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { VISITOR_COOKIE_SECONDS } from "@/lib/consent";

/**
 * Matomo, self-hosted, no personal data. Cookieless until the consent banner
 * records a yes (`requireCookieConsent`). Page views are sent by
 * `<AnalyticsTracker />`.
 */
export function Analytics() {
  const url = process.env.NEXT_PUBLIC_MATOMO_URL;
  const siteId = process.env.NEXT_PUBLIC_MATOMO_SITE_ID;
  if (!url || !siteId) return null;

  // Ensure a trailing slash to build the tracker URLs.
  const base = url.endsWith("/") ? url : `${url}/`;

  return (
    <>
      <Script id="matomo" strategy="lazyOnload">
        {`
          var _paq = (window._paq = window._paq || []);
          _paq.push(["requireCookieConsent"]);
          _paq.push(["setVisitorCookieTimeout", ${VISITOR_COOKIE_SECONDS}]);
          _paq.push(["enableLinkTracking"]);
          _paq.push(["enableHeartBeatTimer"]);
          (function () {
            var u = ${JSON.stringify(base)};
            _paq.push(["setTrackerUrl", u + "matomo.php"]);
            _paq.push(["setSiteId", ${JSON.stringify(String(siteId))}]);
            var d = document,
              g = d.createElement("script"),
              s = d.getElementsByTagName("script")[0];
            g.async = true;
            g.src = u + "matomo.js";
            s.parentNode.insertBefore(g, s);
          })();
        `}
      </Script>
      <AnalyticsTracker />
    </>
  );
}
