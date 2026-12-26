import { seededRandom } from '../game/daily';
import { DIFFICULTIES, generatePuzzle, RULES } from '../game/generator';
import expertBank from '../game/bank/expert.json';
import swordfishBank from '../game/bank/swordfish.json';
import xyWingBank from '../game/bank/xy-wing.json';
import xyzWingBank from '../game/bank/xyz-wing.json';
import { findConflicts, Grid, PEERS, UNITS } from '../game/grid';
import { solveWithLogic } from '../game/solver';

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
    const random = seededRandom('test');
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
});

test.each([
  ['X-wings and triples', expertBank, 3, undefined],
  ['a swordfish', swordfishBank, 4, 'swordfish'],
  ['an XY-wing', xyWingBank, 4, 'XY-wing'],
  ['an XYZ-wing', xyzWingBank, 4, 'XYZ-wing'],
] as const)('every stored puzzle for %s needs it and has one solution', (_, bank, level, technique) => {
  expect(new Set(bank).size).toBe(bank.length);
  for (const text of bank) {
    const puzzle = parse(text);
    expect(solveWithLogic(puzzle)).toMatchObject({ solved: true, level });
    if (technique) expect(solveWithLogic(puzzle, level, technique).solved).toBe(false);
    expect(countSolutions(puzzle)).toBe(1);
  }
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
