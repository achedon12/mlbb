import { NextResponse } from "next/server";
import { GAMES_EPOCH, isDailyGame } from "@/lib/daily-games";
import { dailyPuzzle } from "@/lib/daily-games-data";
import { dayUtc, isValidDay, shiftDay } from "@/lib/quiz";

/**
 * Puzzle of a daily game for one day (`/daily-games/pick-ban-2026-12-17.json`).
 * The page stays static; the browser asks for the puzzle of its UTC date after
 * mounting. Practice puzzles are served by number (`pick-ban-practice-7.json`).
 * The extension lets the proxy pass it without a language prefix.
 * Served up to tomorrow: a slightly fast clock hits no error, and the days
 * ahead stay secret.
 */
export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const file = (await params).file;
  const practice = /^([a-z-]+)-(practice-\d{1,3})\.json$/.exec(file);
  if (practice) {
    const puzzle = isDailyGame(practice[1]) ? dailyPuzzle(practice[1], practice[2]) : null;
    if (!puzzle) return new NextResponse(null, { status: 404 });
    return NextResponse.json(puzzle, { headers: { "Cache-Control": "public, max-age=3600" } });
  }
  const m = /^([a-z-]+)-(\d{4}-\d{2}-\d{2})\.json$/.exec(file);
  if (!m || !isDailyGame(m[1]) || !isValidDay(m[2])) return new NextResponse(null, { status: 404 });
  const today = dayUtc(new Date());
  if (m[2] < GAMES_EPOCH || m[2] > shiftDay(today, 1)) return new NextResponse(null, { status: 404 });
  const puzzle = dailyPuzzle(m[1], m[2]);
  if (!puzzle) return new NextResponse(null, { status: 404 });
  // Frozen once its day has come; tomorrow's may still be redrawn by a sync.
  return NextResponse.json(puzzle, { headers: { "Cache-Control": `public, max-age=${m[2] <= today ? 86400 : 600}` } });
}
