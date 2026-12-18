"use client";

import { createContext, useContext, useEffect, useId, useState } from "react";
import { Star, ThumbsDown, ThumbsUp } from "lucide-react";
import { Flash } from "@/components/dex-states";
import { LoginLink } from "@/components/login-link";
import { QUIET, ReportButton } from "@/components/community/post-actions";
import { refusal, send } from "@/components/community/request";
import { useLocale, useT } from "@/i18n/provider";
import { LOCALE_INTL } from "@/i18n/config";
import { trackEvent } from "@/lib/analytics";
import { plural } from "@/lib/player-format";
import {
  COMMENT_MAX,
  formatAverage,
  percent,
  RATING_MAX,
  withoutVote,
  type OwnReview,
  type ReviewComment,
  type ReviewSummary,
} from "@/lib/skin-reviews/logic";
import { cn } from "@/lib/utils";

/** The gallery page stays static: one request per page reads every skin's figures, then each card shows its own. */

interface Reviews {
  summaries: Record<string, ReviewSummary>;
  mine: Record<string, OwnReview>;
  comments: Record<string, ReviewComment[]>;
  signedIn: boolean;
}

type State = { status: "loading" } | { status: "off" } | ({ status: "ready" } & Reviews);

const Context = createContext<{ state: State; hero: string; change: (skinId: string, summary: ReviewSummary | null, mine: OwnReview | null) => void } | null>(null);

export function SkinReviewsProvider({ hero, children }: { hero: string; children: React.ReactNode }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let live = true;
    fetch(`/api/skins/reviews?hero=${encodeURIComponent(hero)}`)
      .then(async (r) => (r.ok ? ((await r.json()) as Reviews) : null))
      .catch(() => null)
      .then((data) => {
        if (live) setState(data ? { status: "ready", ...data } : { status: "off" });
      });
    return () => {
      live = false;
    };
  }, [hero]);

  function change(skinId: string, summary: ReviewSummary | null, mine: OwnReview | null) {
    setState((s) => {
      if (s.status !== "ready") return s;
      const summaries = { ...s.summaries };
      const own = { ...s.mine };
      if (summary) summaries[skinId] = summary;
      else delete summaries[skinId];
      if (mine) own[skinId] = mine;
      else delete own[skinId];
      return { ...s, summaries, mine: own };
    });
  }

  return <Context.Provider value={{ state, hero, change }}>{children}</Context.Provider>;
}

export function SkinSummaryLine({ summary, className }: { summary: ReviewSummary; className?: string }) {
  const t = useT();
  const locale = useLocale();
  return (
    <p className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-chalk-300", className)}>
      <span className="inline-flex items-center gap-1 font-semibold text-chalk-100">
        <Star size={15} aria-hidden className="fill-gold-400 text-gold-400" />
        {t("pages.skinReviewsUI.average", { avg: formatAverage(summary.average, LOCALE_INTL[locale]), max: RATING_MAX })}
      </span>
      <span className="tabular-nums">{t(`pages.skinReviewsUI.votes.${plural(summary.votes, locale)}`, { n: summary.votes })}</span>
      <span>{t("pages.skinReviewsUI.worthItShare", { n: percent(summary.worthIt) })}</span>
    </p>
  );
}

export function SkinRating({ skinId, skinName }: { skinId: string; skinName: string }) {
  const t = useT();
  const context = useContext(Context);
  const formId = useId();
  const [open, setOpen] = useState(false);

  if (!context) return null;
  const { state } = context;
  if (state.status === "off") return null;
  if (state.status === "loading") return <div aria-hidden className="mt-4 min-h-11" />;

  const summary = state.summaries[skinId];
  const mine = state.mine[skinId] ?? null;
  const comments = state.comments[skinId] ?? [];

  return (
    <section aria-label={t("pages.skinReviewsUI.title", { skin: skinName })} className="mt-4 border-t border-night-800 pt-3">
      {summary ? (
        <SkinSummaryLine summary={summary} />
      ) : (
        <p className="text-sm text-chalk-400">{t("pages.skinReviewsUI.none")}</p>
      )}
      <div className="mt-1 flex flex-wrap items-center gap-x-4">
        {state.signedIn ? (
          <button type="button" className={cn(QUIET, "text-gold-400 hover:text-gold-300")} aria-expanded={open} aria-controls={formId} onClick={() => setOpen((o) => !o)}>
            <Star size={15} aria-hidden />
            {mine ? t("pages.skinReviewsUI.change") : t("pages.skinReviewsUI.rate")}
          </button>
        ) : (
          <LoginLink className="inline-flex min-h-11 items-center text-sm text-gold-400 underline underline-offset-4 hover:text-gold-300">
            {t("pages.skinReviewsUI.signIn")}
          </LoginLink>
        )}
      </div>
      {open && state.signedIn && (
        <ReviewForm id={formId} skinId={skinId} mine={mine} onDone={() => setOpen(false)} />
      )}
      {comments.length > 0 && (
        <ul className="mt-2 space-y-2">
          {comments.map((c) => (
            <li key={c.id} className="text-sm">
              <p className="break-words text-chalk-200">« {c.comment} »</p>
              <p className="flex flex-wrap items-center gap-x-2 text-xs text-chalk-500">
                <span>{c.author}</span>
                <span aria-hidden>·</span>
                <span>{t("pages.skinReviewsUI.stars", { n: c.rating, max: RATING_MAX })}</span>
                <span aria-hidden>·</span>
                <span>{c.worthIt ? t("pages.skinReviewsUI.yes") : t("pages.skinReviewsUI.no")}</span>
                {!c.own && <ReportButton kind="review" id={c.id} signedIn={state.signedIn} />}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ReviewForm({ id, skinId, mine, onDone }: { id: string; skinId: string; mine: OwnReview | null; onDone: () => void }) {
  const t = useT();
  const context = useContext(Context)!;
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [worthIt, setWorthIt] = useState<boolean | null>(mine?.worthIt ?? null);
  const [comment, setComment] = useState(mine?.comment ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1 || worthIt === null) {
      setError(t("pages.skinReviewsUI.incomplete"));
      return;
    }
    setBusy(true);
    setError(null);
    const body = { skinId, rating, worthIt, ...(comment.trim() ? { comment } : {}) };
    const answer = await send("POST", "/api/skins/reviews", body);
    setBusy(false);
    if (answer.status === 200) {
      context.change(skinId, answer.data.summary as ReviewSummary, { rating, worthIt, comment: comment.trim() || null });
      trackEvent("Skins", "Rate", context.hero, rating);
      onDone();
    } else if (answer.status === 400 && answer.data.error === "comment") setError(t("pages.skinReviewsUI.commentInvalid", { max: COMMENT_MAX }));
    else setError(refusal(t, answer));
  }

  async function remove() {
    setBusy(true);
    setError(null);
    const answer = await send("DELETE", `/api/skins/reviews?skinId=${encodeURIComponent(skinId)}`);
    setBusy(false);
    if (answer.status === 204 || answer.status === 404) {
      const s = context.state.status === "ready" ? context.state.summaries[skinId] : undefined;
      const left = s && mine ? withoutVote(s, mine) : null;
      context.change(skinId, left, null);
      trackEvent("Skins", "Unrate", context.hero);
      onDone();
    } else setError(refusal(t, answer));
  }

  const radio = "peer sr-only";
  const chip = "bevel-sm inline-flex min-h-11 cursor-pointer items-center gap-1.5 border border-night-700 px-3 text-sm text-chalk-300 peer-checked:border-gold-500 peer-checked:text-gold-300 peer-focus-visible:outline-2 peer-focus-visible:outline-gold-400";

  return (
    <form id={id} onSubmit={submit} className="bevel-sm mt-2 space-y-3 border border-night-700 bg-night-900 p-4">
      <fieldset>
        <legend className="text-sm font-semibold text-chalk-100">{t("pages.skinReviewsUI.ratingLabel")}</legend>
        <div className="mt-2 flex flex-wrap gap-1">
          {Array.from({ length: RATING_MAX }, (_, i) => i + 1).map((n) => (
            <label key={n}>
              <input type="radio" name={`${id}-rating`} value={n} checked={rating === n} onChange={() => setRating(n)} className={radio} />
              <span className={chip}>
                <Star size={15} aria-hidden className={n <= rating ? "fill-gold-400 text-gold-400" : undefined} />
                <span className="tabular-nums">{n}</span>
                <span className="sr-only">{t("pages.skinReviewsUI.stars", { n, max: RATING_MAX })}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-semibold text-chalk-100">{t("pages.skinReviewsUI.worthItQuestion")}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {([true, false] as const).map((v) => (
            <label key={String(v)}>
              <input type="radio" name={`${id}-worth`} checked={worthIt === v} onChange={() => setWorthIt(v)} className={radio} />
              <span className={chip}>
                {v ? <ThumbsUp size={15} aria-hidden /> : <ThumbsDown size={15} aria-hidden />}
                {v ? t("pages.skinReviewsUI.yes") : t("pages.skinReviewsUI.no")}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-xs text-chalk-400">
        {t("pages.skinReviewsUI.commentLabel", { max: COMMENT_MAX })}
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={COMMENT_MAX}
          rows={2}
          className="bevel-sm mt-1 block w-full border border-night-700 bg-night-950 px-3 py-2 text-sm text-chalk-100 outline-none focus:border-gold-500"
        />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={busy}
          className="bevel-sm inline-flex min-h-11 items-center bg-gold-400 px-4 text-sm font-semibold text-night-950 hover:bg-gold-300 disabled:opacity-60"
        >
          {t("pages.skinReviewsUI.send")}
        </button>
        {mine && (
          <button type="button" disabled={busy} onClick={remove} className={cn(QUIET, "hover:text-blood-400")}>
            {t("pages.skinReviewsUI.remove")}
          </button>
        )}
      </div>
      {error && (
        <p role="alert">
          <Flash tone="error">{error}</Flash>
        </p>
      )}
    </form>
  );
}
