import { addDays, DailyResult, DateKey, fromDateKey, HINT_COST } from './game/daily';
import type { Difficulty } from './game/puzzles';

export const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  normal: 'Normal',
  hard: 'Hard',
  expert: 'Expert',
  master: 'Master',
  custom: 'Custom',
};

/** 5 becomes "5.0" */
export const formatRating = (rating: number) => rating.toFixed(1);

/** "Master", or "Master 3.8" if the puzzle's rating is known. */
export const nameGame = ({ difficulty, rating }: { difficulty: Difficulty; rating?: number }) =>
  rating === undefined ? DIFFICULTY_NAMES[difficulty] : `${DIFFICULTY_NAMES[difficulty]} ${formatRating(rating)}`;

/** 75 becomes "1:15" and 3675 becomes "1:01:15". */
export function formatTime(totalSeconds: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const seconds = totalSeconds % 60;
  return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

type Tally = Pick<DailyResult, 'errors' | 'hints' | 'seconds' | 'tries'>;

/** Wrong digits, without the hearts that hints took. */
export const mistakesIn = ({ errors, hints = 0 }: Pick<Tally, 'errors' | 'hints'>) => errors - hints * HINT_COST;

/** "1 mistake and 2 hints". Each hint counts for as many hearts as it took. */
export function countMistakes({ errors, hints = 0 }: Pick<Tally, 'errors' | 'hints'>): string {
  const mistakes = mistakesIn({ errors, hints });
  const counted = mistakes === 0 ? 'no mistakes' : mistakes === 1 ? '1 mistake' : `${mistakes} mistakes`;
  if (!hints) return counted;
  const taken = countHints(hints);
  return mistakes ? `${counted} and ${taken}` : taken;
}

export const countHints = (hints: number) => (hints === 1 ? '1 hint' : `${hints} hints`);

/** "Solved in 6:10 with 1 mistake", and how many tries it took if it was more than one. */
export const describeSolve = ({ seconds, tries, ...tally }: Tally) =>
  `Solved in ${formatTime(seconds)} with ${countMistakes(tally)}${tries > 1 ? `, in ${tries} tries` : ''}`;

export const countDays = (days: number) => (days === 1 ? '1 day' : `${days} days`);

/** "Saturday, December 26" */
export const formatDay = (date: Date) =>
  date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

/** "Today", "Yesterday", "Dec 24", or "Dec 24, 2025" in another year. */
export function formatRecentDay(day: DateKey, today: DateKey): string {
  if (day === today) return 'Today';
  if (day === addDays(today, -1)) return 'Yesterday';
  const year = day.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric';
  return fromDateKey(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year });
}

/** "December 2026" */
export const formatMonth = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
