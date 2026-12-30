/**
 * One budget for every call this server makes to a rate-limited service. All
 * visitors leave through the same address, so the service sees them as one
 * client: without a shared budget, ten players opening their match history at
 * once can trip its limit and pause the service for everyone.
 *
 * A token bucket: up to `burst` calls start at once, then `perSecond` more
 * each second. Over any `w` seconds no more than `burst + perSecond × w` calls
 * start, so the service's own window is never exceeded. A call past the
 * budget waits its turn, a few hundred milliseconds per call ahead of it;
 * urgent calls (signing in, the profile) pass before background ones (match
 * details). A call that would wait longer than `maxWaitMs` is refused at once,
 * so a page answers "unavailable" quickly instead of hanging.
 */

export type Priority = "high" | "low";

export interface RateGate {
  /** Resolves true when the call may start, false when it would wait too long. */
  acquire(priority?: Priority): Promise<boolean>;
  /** Calls waiting for a slot. */
  waiting(): number;
  /** Refills the bucket and refuses every waiter. For tests. */
  reset(): void;
}

interface Waiter {
  priority: Priority;
  deadline: number;
  resolve: (ok: boolean) => void;
}

export function createRateGate({
  burst,
  perSecond,
  maxWaitMs,
  now = () => Date.now(),
}: {
  burst: number;
  perSecond: number;
  maxWaitMs: number;
  now?: () => number;
}): RateGate {
  const interval = 1000 / perSecond;
  let tokens = burst;
  let refilledAt = now();
  let queue: Waiter[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;

  const refill = (t: number) => {
    tokens = Math.min(burst, tokens + (t - refilledAt) / interval);
    refilledAt = t;
  };

  const schedule = () => {
    if (timer !== null || queue.length === 0) return;
    const wait = Math.max(1, Math.ceil((1 - tokens) * interval));
    timer = setTimeout(() => {
      timer = null;
      drain();
    }, wait);
  };

  const drain = () => {
    const t = now();
    refill(t);
    // Waiters past their deadline are refused rather than started late.
    queue = queue.filter((w) => {
      if (w.deadline >= t) return true;
      w.resolve(false);
      return false;
    });
    while (queue.length > 0 && tokens >= 1) {
      tokens -= 1;
      queue.shift()!.resolve(true);
    }
    schedule();
  };

  return {
    acquire(priority = "low") {
      const t = now();
      refill(t);
      if (queue.length === 0 && tokens >= 1) {
        tokens -= 1;
        return Promise.resolve(true);
      }
      // Every waiter ahead of this one takes a token first.
      const ahead = priority === "high" ? queue.filter((w) => w.priority === "high").length : queue.length;
      const estimate = (ahead + 1 - tokens) * interval;
      if (estimate > maxWaitMs) return Promise.resolve(false);

      return new Promise<boolean>((resolve) => {
        const waiter: Waiter = { priority, deadline: t + maxWaitMs, resolve };
        const firstLow = priority === "high" ? queue.findIndex((w) => w.priority === "low") : -1;
        if (firstLow === -1) queue.push(waiter);
        else queue.splice(firstLow, 0, waiter);
        schedule();
      });
    },
    waiting: () => queue.length,
    reset() {
      if (timer !== null) clearTimeout(timer);
      timer = null;
      for (const w of queue) w.resolve(false);
      queue = [];
      tokens = burst;
      refilledAt = now();
    },
  };
}
