import { ALL_DIGITS, bit, countBits, Grid, onlyDigit, PEERS } from './grid';
import { Level, solveWithLogic } from './solver';

export const DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export type Puzzle = { puzzle: Grid; solution: Grid };

type Random = () => number;

/** The hardest technique a puzzle must need, and the fewest clues it may be cut down to. */
export const RULES: Record<Difficulty, { level: Level; minClues: number }> = {
  easy: { level: 1, minClues: 40 },
  medium: { level: 1, minClues: 30 },
  hard: { level: 2, minClues: 25 },
  expert: { level: 3, minClues: 22 },
};

const MAX_ATTEMPTS = 60;

function shuffle<T>(items: T[], random: Random): T[] {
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
function removeClues(solution: Grid, level: Level, minClues: number, random: Random): Grid {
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
 * Creates a puzzle with exactly one solution that can be reached without guessing.
 * It gives the app a chance to draw between attempts, because the harder levels can take several.
 */
export async function generatePuzzle(difficulty: Difficulty, random: Random = Math.random): Promise<Puzzle> {
  const { level, minClues } = RULES[difficulty];
  let best: (Puzzle & { level: Level }) | null = null;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    const solution = createSolution(random);
    const puzzle = removeClues(solution, level, minClues, random);
    const needed = solveWithLogic(puzzle, level).level;
    if (!best || needed > best.level) best = { puzzle, solution, level: needed };
    if (best.level === level) break;
  }
  return { puzzle: best!.puzzle, solution: best!.solution };
}
