/** The levels with a fixed range of ratings, from the puzzle bank's scale of 1.2 to 9.3. */
export const LEVEL_RATINGS = {
  normal: [1.5, 2.1],
  hard: [2.2, 2.8],
  expert: [2.9, 3.5],
  master: [3.6, 4.2],
} as const;
export type Level = keyof typeof LEVEL_RATINGS;
export const LEVELS = Object.keys(LEVEL_RATINGS) as Level[];

export function isInLevel(rating: number, level: Level): boolean {
  const [from, to] = LEVEL_RATINGS[level];
  return rating >= from && rating <= to;
}

/** The level that a rating belongs to. Ratings above master have none. */
export const levelOf = (rating: number) => LEVELS.find((level) => isInLevel(rating, level));
