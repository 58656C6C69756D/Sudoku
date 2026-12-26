import { ALL_DIGITS, bit, colOf, countBits, Grid, onlyDigit, PEERS, rowOf } from './grid';
import expertBank from './bank/expert.json';
import swordfishBank from './bank/swordfish.json';
import xyWingBank from './bank/xy-wing.json';
import xyzWingBank from './bank/xyz-wing.json';
import { Level, solveWithLogic } from './solver';

export const DIFFICULTIES = ['easy', 'medium', 'hard', 'expert', 'master'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type Puzzle = { puzzle: Grid; solution: Grid };

type Random = () => number;

/** The level of technique a puzzle must need, and the fewest clues it may have. */
export const RULES: Record<Difficulty, { level: Level; minClues: number }> = {
  easy: { level: 1, minClues: 40 },
  medium: { level: 1, minClues: 30 },
  hard: { level: 2, minClues: 25 },
  expert: { level: 3, minClues: 22 },
  master: { level: 4, minClues: 22 },
};

/**
 * Puzzles that need the advanced techniques are too rare to search for on a phone: about 1 in 85
 * for expert, and 1 in 350 for a swordfish. These were found ahead of time by
 * scripts/find-puzzles.ts, and each is disguised in one of billions of ways when it's used.
 */
const BANKS: Partial<Record<Difficulty, string[]>> = {
  expert: expertBank,
  master: [...swordfishBank, ...xyWingBank, ...xyzWingBank],
};

const MAX_ATTEMPTS = 60;

export function shuffle<T>(items: T[], random: Random): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** A random, completely filled grid. */
export function createSolution(random: Random = Math.random): Grid {
  const grid: Grid = new Array(81).fill(0);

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

    const digits: number[] = [];
    for (let mask = targetMask; mask; mask &= mask - 1) digits.push(onlyDigit(mask & -mask));
    for (const digit of shuffle(digits, random)) {
      grid[target] = digit;
      if (fill()) return true;
    }
    grid[target] = 0;
    return false;
  };

  fill();
  return grid;
}

/** Clears cells in random order for as long as the puzzle can still be solved by logic at this level. */
export function removeClues(solution: Grid, level: Level, minClues: number, random: Random): Grid {
  const puzzle = [...solution];
  let clues = 81;
  for (const cell of shuffle(solution.map((_, i) => i), random)) {
    if (clues === minClues) break;
    puzzle[cell] = 0;
    if (solveWithLogic(puzzle, level).solved) clues--;
    else puzzle[cell] = solution[cell];
  }
  return puzzle;
}

/**
 * Makes a puzzle look new by swapping digits, rows, columns and the two directions, in ways that
 * keep the rules intact. The same techniques solve it.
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

/** Creates a puzzle with exactly one solution that can be reached without guessing. */
export async function generatePuzzle(difficulty: Difficulty, random: Random = Math.random): Promise<Puzzle> {
  const bank = BANKS[difficulty];
  if (bank) {
    const found = [...bank[Math.floor(random() * bank.length)]].map(Number);
    const puzzle = disguise(found, random);
    return { puzzle, solution: solveWithLogic(puzzle).grid };
  }

  const { level, minClues } = RULES[difficulty];
  let best: (Puzzle & { level: Level }) | null = null;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    // Give the app a chance to draw between attempts.
    await new Promise((resolve) => setTimeout(resolve, 0));
    const solution = createSolution(random);
    const puzzle = removeClues(solution, level, minClues, random);
    const needed = solveWithLogic(puzzle, level).level;
    if (!best || needed > best.level) best = { puzzle, solution, level: needed };
    if (best.level === level) break;
  }
  return { puzzle: best!.puzzle, solution: best!.solution };
}
