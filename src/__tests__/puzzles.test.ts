import { DIFFICULTIES, generatePuzzle, RULES } from '../game/generator';
import { findConflicts, Grid, PEERS, UNITS } from '../game/grid';
import { findNextCell, solveWithLogic } from '../game/solver';

/** A repeatable stand-in for Math.random, so that a failure can be reproduced. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Counts solutions by brute force, up to 2, without using any of the app's solving logic. */
function countSolutions(puzzle: Grid): number {
  const grid = [...puzzle];
  const search = (): number => {
    let target = -1;
    let options: number[] = [];
    for (let cell = 0; cell < 81; cell++) {
      if (grid[cell]) continue;
      const used = new Set(PEERS[cell].map((peer) => grid[peer]));
      const free = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((digit) => !used.has(digit));
      if (target < 0 || free.length < options.length) [target, options] = [cell, free];
    }
    if (target < 0) return 1;
    let found = 0;
    for (const digit of options) {
      grid[target] = digit;
      found += search();
      if (found > 1) break;
    }
    grid[target] = 0;
    return found;
  };
  return search();
}

const parse = (text: string): Grid => [...text].map(Number);

describe.each(DIFFICULTIES)('%s puzzles', (difficulty) => {
  const { level, minClues } = RULES[difficulty];

  test('are valid, have one solution and need the right techniques', async () => {
    const random = seeded(7);
    for (let i = 0; i < 12; i++) {
      const { puzzle, solution } = await generatePuzzle(difficulty, random);
      for (const unit of UNITS) {
        expect(unit.map((cell) => solution[cell]).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      }
      expect(puzzle.every((digit, cell) => !digit || digit === solution[cell])).toBe(true);
      expect(puzzle.filter(Boolean).length).toBeGreaterThanOrEqual(minClues);
      expect(countSolutions(puzzle)).toBe(1);
      expect(solveWithLogic(puzzle)).toEqual({ solved: true, level, grid: solution });
    }
  });
});

test('solves a known puzzle', () => {
  const puzzle = parse('530070000600195000098000060800060003400803001700020006060000280000419005000080079');
  const solution = parse('534678912672195348198342567859761423426853791713924856961537284287419635345286179');
  expect(solveWithLogic(puzzle)).toEqual({ solved: true, level: 1, grid: solution });
  const next = findNextCell(puzzle);
  expect(next).not.toBeNull();
  expect(puzzle[next!]).toBe(0);
});

test('does not claim to solve a puzzle with many solutions', () => {
  expect(solveWithLogic(new Array(81).fill(0)).solved).toBe(false);
});

test('finds repeated digits', () => {
  const grid: Grid = new Array(81).fill(0);
  grid[0] = 5;
  grid[8] = 5;
  grid[40] = 5;
  expect([...findConflicts(grid)]).toEqual([0, 8]);
});
