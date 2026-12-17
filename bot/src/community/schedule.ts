/**
 * When the official server's monthly tier list vote and weekly challenge
 * are due, in Paris time (the server's), pure. Each window is wide enough
 * for a bot that was down at the exact hour to catch up, and narrow enough
 * that a first start late in the period never posts something stale.
 */

export const TIME_ZONE = "Europe/Paris";
/** The monthly vote opens on the 1st from this hour. */
export const VOTE_OPEN_HOUR = 10;
/** Last day of the month a missed vote post is still made: later, the month is skipped. */
export const VOTE_OPEN_LAST_DAY = 25;
/** The month's results are posted on the 1st of the next month from this hour (before the new vote)… */
export const VOTE_RESULTS_HOUR = 9;
/** …and still on the following days, up to this one, when the bot was down. */
export const VOTE_RESULTS_LAST_DAY = 7;
/** The week's challenge is posted on Monday from this hour, or later in the week (up to Saturday) when missed. */
export const CHALLENGE_OPEN_HOUR = 10;
/** Entries close and the winner is announced on Sunday from this hour; caught up on Monday and Tuesday. */
export const CHALLENGE_CLOSE_HOUR = 20;

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  weekday: "short",
});

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export interface ParisTime {
  /** YYYY-MM-DD */
  day: string;
  /** YYYY-MM */
  month: string;
  /** 1 for Monday … 7 for Sunday. */
  weekday: number;
  hour: number;
  minute: number;
}

/** Paris day, month, weekday and time of an instant. */
export function parisTime(now: number): ParisTime {
  const p = Object.fromEntries(parts.formatToParts(new Date(now)).map((x) => [x.type, x.value]));
  return {
    day: `${p.year}-${p.month}-${p.day}`,
    month: `${p.year}-${p.month}`,
    weekday: WEEKDAYS.indexOf(p.weekday ?? "") + 1,
    hour: Number(p.hour),
    minute: Number(p.minute),
  };
}

export function shiftDay(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function shiftMonth(month: string, n: number): string {
  const [y, m] = month.split("-").map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

/** The instant of a Paris wall-clock time (`day` at `hour`:00), summer time included. */
export function parisInstant(day: string, hour: number): number {
  const wanted = Date.parse(`${day}T${String(hour).padStart(2, "0")}:00:00Z`);
  let guess = wanted - 60 * 60_000;
  // Two rounds settle it: the offset is one or two hours, and changes at most once a night.
  for (let i = 0; i < 2; i++) {
    const p = parisTime(guess);
    const seen = Date.parse(`${p.day}T${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}:00Z`);
    guess += wanted - seen;
  }
  return guess;
}

/** The month whose vote should be open now, or null outside the opening window. */
export function voteOpenDue(now: number): string | null {
  const p = parisTime(now);
  const date = Number(p.day.slice(8));
  if (date > VOTE_OPEN_LAST_DAY || (date === 1 && p.hour < VOTE_OPEN_HOUR)) return null;
  return p.month;
}

/** The month whose results should be posted now (the one before), or null. */
export function voteResultsDue(now: number): string | null {
  const p = parisTime(now);
  const date = Number(p.day.slice(8));
  if (date > VOTE_RESULTS_LAST_DAY || (date === 1 && p.hour < VOTE_RESULTS_HOUR)) return null;
  return shiftMonth(p.month, -1);
}

/** The Monday of the Paris week holding `day`. */
export function mondayOf(day: string): string {
  const weekday = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7; // 0 for Monday
  return shiftDay(day, -weekday);
}

/** The week (its Monday) whose challenge should be posted now, or null. */
export function challengeOpenDue(now: number): string | null {
  const p = parisTime(now);
  if (p.weekday === 7 || (p.weekday === 1 && p.hour < CHALLENGE_OPEN_HOUR)) return null;
  return mondayOf(p.day);
}

/** When a week's entries close: its Sunday at 20:00 in Paris. */
export function challengeCutoff(week: string): number {
  return parisInstant(shiftDay(week, 6), CHALLENGE_CLOSE_HOUR);
}

/** The week (its Monday) whose winner should be announced now, or null. */
export function challengeCloseDue(now: number): string | null {
  const p = parisTime(now);
  if (p.weekday === 7) return p.hour >= CHALLENGE_CLOSE_HOUR ? mondayOf(p.day) : null;
  if (p.weekday <= 2) return shiftDay(mondayOf(p.day), -7);
  return null;
}
