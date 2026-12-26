import { generatePuzzle, Puzzle } from './generator';

/** A calendar day in the phone's own time zone, written as "2026-12-31" so that days sort as text. */
export type DateKey = string;

export type Medal = 'gold' | 'silver' | 'bronze' | 'iron' | 'failed';
export const MEDALS: Medal[] = ['gold', 'silver', 'bronze', 'iron', 'failed'];

/** Mistakes and time add up over all of the day's tries. */
export type DailyResult = {
  medal: Medal;
  /** Hearts lost: one for each mistake and two for each hint. */
  errors: number;
  /** Missing if there were none. */
  hints?: number;
  seconds: number;
  tries: number;
  /** Solved on the day itself. Only these days count for the streak. */
  onTime: boolean;
  difficulty: DailyDifficulty;
};
export type DailyResults = Record<DateKey, DailyResult>;

/** The levels to choose from each day. */
export const DAILY_DIFFICULTIES = ['hard', 'expert', 'master'] as const;
export type DailyDifficulty = (typeof DAILY_DIFFICULTIES)[number];

/** One more mistake than this ends a try at the daily puzzle. */
export const MAX_ERRORS = 3;

const pad = (n: number) => String(n).padStart(2, '0');

export const toDateKey = (date: Date): DateKey =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** Noon, so that adding days never lands on another date when the clocks change. */
export function fromDateKey(key: DateKey): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day, 12);
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = fromDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

/** A random sequence that is always the same for the same text. */
export function seededRandom(text: string): () => number {
  let seed = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) seed = Math.imul(seed ^ text.charCodeAt(i), 0x01000193);
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The day's puzzle for a level, which is the same on every phone. */
export const generateDailyPuzzle = (key: DateKey, difficulty: DailyDifficulty): Promise<Puzzle> =>
  generatePuzzle(difficulty, seededRandom(`daily ${key} ${difficulty}`));

/** The medal for a solved puzzle. More than three mistakes takes at least one retry. */
/** How many hearts a hint takes. */
export const HINT_COST = 2;

export function medalForErrors(errors: number): Medal {
  if (errors === 0) return 'gold';
  if (errors === 1) return 'silver';
  return errors <= MAX_ERRORS ? 'bronze' : 'iron';
}

const countsForStreak = (result: DailyResult | undefined) =>
  result !== undefined && result.onTime && result.medal !== 'failed';

/**
 * The days solved in a row up to today, latest first. Until today's puzzle is solved, the streak
 * is the one that ended yesterday.
 */
export function streakDays(results: DailyResults, today: DateKey): DateKey[] {
  const days: DateKey[] = [];
  let day = countsForStreak(results[today]) ? today : addDays(today, -1);
  for (; countsForStreak(results[day]); day = addDays(day, -1)) days.push(day);
  return days;
}

export const currentStreak = (results: DailyResults, today: DateKey) => streakDays(results, today).length;

export function bestStreak(results: DailyResults): number {
  let best = 0;
  let streak = 0;
  let previous: DateKey | null = null;
  for (const day of Object.keys(results).sort()) {
    if (!countsForStreak(results[day])) continue;
    streak = previous !== null && addDays(previous, 1) === day ? streak + 1 : 1;
    best = Math.max(best, streak);
    previous = day;
  }
  return best;
}
