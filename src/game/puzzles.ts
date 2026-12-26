import expert from './bank/expert.json';
import extreme from './bank/extreme.json';
import hard from './bank/hard.json';
import master from './bank/master.json';
import normal from './bank/normal.json';
import { ALL_DIGITS, bit, colOf, countBits, Grid, onlyDigit, PEERS, rowOf } from './grid';

export const DIFFICULTIES = ['normal', 'hard', 'expert', 'master', 'extreme'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type Puzzle = { puzzle: Grid; solution: Grid };

type Random = () => number;

/**
 * Rated puzzles with one solution each, from the Sudoku Exchange puzzle bank, written one after the other.
 * scripts/pick-puzzles.ts chose them.
 */
const BANK: Record<Difficulty, string> = { normal, hard, expert, master, extreme };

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

export const countPuzzles = (difficulty: Difficulty) => BANK[difficulty].length / 81;

/** Takes a puzzle from the bank, at a place or at random. Places past the end start over. */
export function takePuzzle(difficulty: Difficulty, place?: number, random: Random = Math.random): Puzzle {
  const count = countPuzzles(difficulty);
  const start = (place === undefined ? Math.floor(random() * count) : place % count) * 81;
  const puzzle = disguise([...BANK[difficulty].slice(start, start + 81)].map(Number), random);
  return { puzzle, solution: solve(puzzle) };
}
