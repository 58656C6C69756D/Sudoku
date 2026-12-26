import expert from '../game/bank/expert.json';
import extreme from '../game/bank/extreme.json';
import hard from '../game/bank/hard.json';
import master from '../game/bank/master.json';
import normal from '../game/bank/normal.json';
import { dailyPuzzle, seededRandom } from '../game/daily';
import { findConflicts, Grid, PEERS, UNITS } from '../game/grid';
import { countPuzzles, DIFFICULTIES, solve, takePuzzle } from '../game/puzzles';

/** Counts solutions by brute force, up to 2. */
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

function expectValid({ puzzle, solution }: { puzzle: Grid; solution: Grid }) {
  for (const unit of UNITS) {
    expect(unit.map((cell) => solution[cell]).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  }
  expect(puzzle.every((digit, cell) => !digit || digit === solution[cell])).toBe(true);
  expect(countSolutions(puzzle)).toBe(1);
}

test('solves a known puzzle', () => {
  const puzzle = parse('530070000600195000098000060800060003400803001700020006060000280000419005000080079');
  const solution = parse('534678912672195348198342567859761423426853791713924856961537284287419635345286179');
  expect(solve(puzzle)).toEqual(solution);
});

test('the bank is complete, and no puzzle is in it twice', () => {
  const all = [normal, hard, expert, master, extreme].flatMap((bank) => bank.match(/[0-9]{81}/g) ?? []);
  expect(all.length).toBe(50_000);
  expect(new Set(all).size).toBe(all.length);
  expect(DIFFICULTIES.map(countPuzzles)).toEqual([10_000, 10_000, 10_000, 10_000, 10_000]);
});

describe.each(DIFFICULTIES)('%s puzzles', (difficulty) => {
  test('are valid and have one solution', () => {
    // Spread over the bank, because checking all of it takes minutes.
    for (let place = 0; place < countPuzzles(difficulty); place += 250) {
      expectValid(takePuzzle(difficulty, place, seededRandom(`test ${place}`)));
    }
  });

  test('look different each time', () => {
    const random = seededRandom('test');
    const first = takePuzzle(difficulty, 0, random).puzzle;
    const again = takePuzzle(difficulty, 0, random).puzzle;
    expect(again).not.toEqual(first);
    expect(again.filter(Boolean).length).toBe(first.filter(Boolean).length);
  });
});

test('daily puzzles start over after the last one, still in a new look', () => {
  // 10,000 days apart
  const first = dailyPuzzle('2026-12-28', 'hard');
  const later = dailyPuzzle('2054-05-15', 'hard');
  expectValid(later);
  expect(later.puzzle).not.toEqual(first.puzzle);
  expect(later.puzzle.filter(Boolean).length).toBe(first.puzzle.filter(Boolean).length);
});

test('finds repeated digits', () => {
  const grid: Grid = new Array(81).fill(0);
  grid[0] = 5;
  grid[8] = 5;
  grid[40] = 5;
  expect([...findConflicts(grid)]).toEqual([0, 8]);
});
