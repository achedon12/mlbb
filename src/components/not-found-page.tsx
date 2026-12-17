import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NotFoundView } from "@/components/not-found-view";

/**
 * Use `if (!hero) return <NotFoundPage />;` instead of a bare `notFound()`: on
 * the server a bare call yields Next's empty error shell, so crawlers saw an
 * empty body. This renders the 404 view in the layout, then calls `notFound()`
 * inside its own Suspense boundary, which a prerendered page turns into a 404
 * status. Dynamic pages would answer 200, so they keep a bare `notFound()`
 * (list in `tests/unit/not-found-pages.test.ts`).
 */
export function NotFoundPage() {
  return (
    <>
      <NotFoundView />
      <Suspense fallback={null}>
        <NotFoundSignal />
      </Suspense>
    </>
  );
}

function NotFoundSignal(): never {
  notFound();
}
