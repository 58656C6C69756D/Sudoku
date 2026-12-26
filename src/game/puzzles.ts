import bank from './bank.json';
import { ALL_DIGITS, bit, colOf, countBits, Grid, onlyDigit, PEERS, rowOf } from './grid';
import { isInLevel, Level, LEVELS } from './ratings';

/** In a custom game, the player chooses the rating. */
export type Difficulty = Level | 'custom';
export const DIFFICULTIES: Difficulty[] = [...LEVELS, 'custom'];

/** The rating is missing in games from before 0.5.0. */
export type Puzzle = { puzzle: Grid; solution: Grid; rating?: number };

type Random = () => number;

/**
 * Puzzles with one solution each, from the Sudoku Exchange puzzle bank, by their rating from easy to hard.
 * Each text holds a rating's puzzles one after the other. scripts/pick-puzzles.ts chose them.
 */
const BANK = Object.entries(bank).map(([rating, puzzles]) => ({ rating: Number(rating), puzzles }));

/** Every rating that has puzzles, from easy to hard. */
export const RATINGS = BANK.map(({ rating }) => rating);

function shuffle<T>(items: T[], random: Random): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** Fills in a puzzle by trying digits, always in the cell with the fewest that fit. */
export function solve(puzzle: Grid): Grid {
  const grid = [...puzzle];

  const fill = (): boolean => {
    let target = -1;
    let targetMask = 0;
    let fewest = 10;
    for (let cell = 0; cell < 81; cell++) {
      if (grid[cell]) continue;
      let mask = ALL_DIGITS;
      for (const peer of PEERS[cell]) if (grid[peer]) mask &= ~bit(grid[peer]);
      const count = countBits(mask);
      if (count < fewest) [target, targetMask, fewest] = [cell, mask, count];
    }
    if (target < 0) return true;

    for (let mask = targetMask; mask; mask &= mask - 1) {
      grid[target] = onlyDigit(mask & -mask);
      if (fill()) return true;
    }
    grid[target] = 0;
    return false;
  };

  fill();
  return grid;
}

/**
 * Makes a puzzle look new by swapping digits, rows, columns and the two directions, in ways that
 * keep the rules intact. The same reasoning solves it, so it stays as hard as it was.
 */
export function disguise(puzzle: Grid, random: Random): Grid {
  const digits = [0, ...shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], random)];
  /** Lines may trade places within their band of three, and whole bands may too. */
  const lineOrder = () =>
    shuffle([0, 1, 2], random).flatMap((band) => shuffle([0, 1, 2], random).map((line) => band * 3 + line));
  const rows = lineOrder();
  const cols = lineOrder();
  const flip = random() < 0.5;
  return puzzle.map((_, cell) => {
    const row = rows[rowOf(cell)];
    const col = cols[colOf(cell)];
    return digits[puzzle[flip ? col * 9 + row : row * 9 + col]];
  });
}

/** The part of the bank for a level or for a single rating. */
const groupsFor = (choice: Level | number) =>
  BANK.filter(({ rating }) => (typeof choice === 'number' ? rating === choice : isInLevel(rating, choice)));

export const countPuzzles = (choice: Level | number) =>
  groupsFor(choice).reduce((count, { puzzles }) => count + puzzles.length / 81, 0);

/** A prime number, so that steps of this size visit every puzzle once, and mix a level's ratings on the way. */
const STRIDE = 6173;

/** Takes a puzzle of a level or rating, at a place or at random. Places past the end start over. */
export function takePuzzle(choice: Level | number, place?: number, random: Random = Math.random): Puzzle {
  const count = countPuzzles(choice);
  let index = place === undefined ? Math.floor(random() * count) : (place * STRIDE) % count;
  for (const { rating, puzzles } of groupsFor(choice)) {
    const text = puzzles.slice(index * 81, index * 81 + 81);
    if (text) {
      const puzzle = disguise([...text].map(Number), random);
      return { puzzle, solution: solve(puzzle), rating };
    }
    index -= puzzles.length / 81;
  }
  throw new Error(`There are no puzzles for ${choice}`);
}
