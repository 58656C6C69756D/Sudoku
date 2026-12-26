import type { DateKey } from '../game/daily';
import { RATINGS } from '../game/puzzles';
import { LEVEL_RATINGS } from '../game/ratings';

export type Solve = {
  rating: number;
  /** The day it was solved, which for a daily puzzle can be later than the puzzle's own day. */
  day: DateKey;
  /** Time and hints from all tries. */
  seconds: number;
  hints?: number;
  tries: number;
  /** Hearts left at the end of the try that solved it, so at least one. */
  hearts: number;
  daily: boolean;
};

/** Both ends are part of the range. */
export type RatingRange = { from: number; to: number };

/** The range to choose from: up to the hardest solved puzzle, and at least to the end of master. */
export const ratingScale = (history: Solve[]): RatingRange => ({
  from: RATINGS[0],
  to: Math.max(LEVEL_RATINGS.master[1], ...history.map(({ rating }) => rating)),
});

export const isInRange = (rating: number, { from, to }: RatingRange) => rating >= from && rating <= to;

/** Moves one end of the range, no further than the other end. */
export const rangeAfterDrag = ({ from, to }: RatingRange, end: keyof RatingRange, rating: number): RatingRange =>
  end === 'from' ? { from: Math.min(rating, to), to } : { from, to: Math.max(rating, from) };

const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** Null without any puzzles. There is no best time if all of them took hints. */
export function summarize(solves: Solve[]) {
  if (!solves.length) return null;
  const times = solves.filter(({ hints }) => !hints).map(({ seconds }) => seconds);
  return {
    averageSeconds: Math.round(average(solves.map(({ seconds }) => seconds))),
    bestSeconds: times.length ? Math.min(...times) : null,
    averageHearts: average(solves.map(({ hearts }) => hearts)),
  };
}
