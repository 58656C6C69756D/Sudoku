import { ALL_DIGITS, bit, countBits, Grid, onlyDigit, PEERS, UNITS } from './grid';

/**
 * How advanced the reasoning has to be to finish a puzzle:
 * 1. naked and hidden singles
 * 2. locked candidates, naked pairs and hidden pairs
 * 3. naked triples, hidden triples and X-wings
 * 4. swordfish, XY-wings and XYZ-wings
 */
export type Level = 1 | 2 | 3 | 4;

export type LogicResult = { solved: boolean; level: Level; grid: Grid };

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const LINES = [0, 1, 2, 3, 4, 5, 6, 7, 8];

type Board = { grid: Grid; cand: number[] };

function createBoard(puzzle: Grid): Board {
  const board: Board = { grid: new Array(81).fill(0), cand: new Array(81).fill(ALL_DIGITS) };
  for (let cell = 0; cell < 81; cell++) if (puzzle[cell]) place(board, cell, puzzle[cell]);
  return board;
}

function place({ grid, cand }: Board, cell: number, digit: number) {
  grid[cell] = digit;
  cand[cell] = 0;
  const keep = ~bit(digit);
  for (const peer of PEERS[cell]) cand[peer] &= keep;
}

/** Removes candidates from a cell and says whether that changed anything. */
function remove({ cand }: Board, cell: number, mask: number): boolean {
  if (!(cand[cell] & mask)) return false;
  cand[cell] &= ~mask;
  return true;
}

function findNakedSingle({ cand }: Board): [cell: number, digit: number] | null {
  for (let cell = 0; cell < 81; cell++) {
    const mask = cand[cell];
    if (mask && !(mask & (mask - 1))) return [cell, onlyDigit(mask)];
  }
  return null;
}

function findHiddenSingle({ cand }: Board): [cell: number, digit: number] | null {
  for (const unit of UNITS) {
    let once = 0;
    let more = 0;
    for (const cell of unit) {
      more |= once & cand[cell];
      once |= cand[cell];
    }
    once &= ~more;
    if (!once) continue;
    for (const cell of unit) {
      const mask = cand[cell] & once;
      if (mask) return [cell, onlyDigit(mask & -mask)];
    }
  }
  return null;
}

const findSingle = (board: Board) => findNakedSingle(board) ?? findHiddenSingle(board);

/** Each place where a line crosses a box: the cells they share, and the rest of each. */
const CROSSINGS = UNITS.slice(0, 18).flatMap((line) =>
  UNITS.slice(18)
    .filter((box) => line.some((cell) => box.includes(cell)))
    .map((box) => ({
      shared: line.filter((cell) => box.includes(cell)),
      lineRest: line.filter((cell) => !box.includes(cell)),
      boxRest: box.filter((cell) => !line.includes(cell)),
    })),
);

/** If all of a line's or box's spots for a digit are where the two cross, the other has no more of it. */
function lockedCandidates(board: Board): boolean {
  const union = (cells: number[]) => {
    let mask = 0;
    for (const cell of cells) mask |= board.cand[cell];
    return mask;
  };
  let changed = false;
  for (const { shared, lineRest, boxRest } of CROSSINGS) {
    const inShared = union(shared);
    if (!inShared) continue;
    const inLine = union(lineRest);
    const inBox = union(boxRest);
    const fromLine = inShared & ~inBox & inLine;
    const fromBox = inShared & ~inLine & inBox;
    if (fromLine) for (const cell of lineRest) changed = remove(board, cell, fromLine) || changed;
    if (fromBox) for (const cell of boxRest) changed = remove(board, cell, fromBox) || changed;
  }
  return changed;
}

/** `size` cells of a unit that hold only `size` digits between them use up those digits. */
function nakedSubsets(board: Board, size: 2 | 3): boolean {
  let changed = false;
  for (const unit of UNITS) {
    const open = unit.filter((cell) => board.cand[cell]);
    const small = open.filter((cell) => countBits(board.cand[cell]) <= size);
    if (small.length < size || open.length === size) continue;
    forEachSubset(small, size, (subset) => {
      const mask = subset.reduce((m, cell) => m | board.cand[cell], 0);
      if (countBits(mask) !== size) return;
      for (const cell of open) if (!subset.includes(cell)) changed = remove(board, cell, mask) || changed;
    });
  }
  return changed;
}

/** `size` digits that fit only in the same `size` cells of a unit rule out everything else there. */
function hiddenSubsets(board: Board, size: 2 | 3): boolean {
  let changed = false;
  for (const unit of UNITS) {
    /** For each digit, a bitmask of the places in the unit where it fits. */
    const places = DIGITS.map((digit) =>
      unit.reduce((mask, cell, i) => (board.cand[cell] & bit(digit) ? mask | (1 << i) : mask), 0),
    );
    const few = DIGITS.filter((digit) => places[digit - 1] && countBits(places[digit - 1]) <= size);
    forEachSubset(few, size, (digits) => {
      const used = digits.reduce((mask, digit) => mask | places[digit - 1], 0);
      if (countBits(used) !== size) return;
      const others = ALL_DIGITS & ~digits.reduce((mask, digit) => mask | bit(digit), 0);
      unit.forEach((cell, i) => {
        if (used & (1 << i)) changed = remove(board, cell, others) || changed;
      });
    });
  }
  return changed;
}

/**
 * If a digit's places in `size` rows all lie in the same `size` columns, it can't be elsewhere in
 * those columns, and vice versa. That is an X-wing for 2 and a swordfish for 3.
 */
function fish(board: Board, size: 2 | 3): boolean {
  let changed = false;
  for (const [base, cover] of [[0, 9], [9, 0]]) {
    for (const digit of DIGITS) {
      const places = UNITS.slice(base, base + 9).map((unit) =>
        unit.reduce((mask, cell, i) => (board.cand[cell] & bit(digit) ? mask | (1 << i) : mask), 0),
      );
      const lines = LINES.filter((line) => places[line] && countBits(places[line]) <= size);
      forEachSubset(lines, size, (subset) => {
        const used = subset.reduce((mask, line) => mask | places[line], 0);
        if (countBits(used) !== size) return;
        for (const crossing of LINES) {
          if (!(used & (1 << crossing))) continue;
          UNITS[cover + crossing].forEach((cell, line) => {
            if (!subset.includes(line)) changed = remove(board, cell, bit(digit)) || changed;
          });
        }
      });
    }
  }
  return changed;
}

/**
 * A pivot cell sees one cell with candidates XZ and another with YZ. In an XY-wing the pivot holds XY,
 * so one of the other two is Z, and a cell that sees both can't be Z. In an XYZ-wing the pivot holds
 * XYZ, so one of the three is Z, and a cell that sees all of them can't be Z.
 */
function wings(board: Board, pivotSize: 2 | 3): boolean {
  const { cand } = board;
  let changed = false;
  for (let pivot = 0; pivot < 81 && !changed; pivot++) {
    const xyz = cand[pivot];
    if (countBits(xyz) !== pivotSize) continue;
    const pairs = PEERS[pivot].filter(
      (cell) => countBits(cand[cell]) === 2 && countBits(cand[cell] & xyz) === pivotSize - 1,
    );
    forEachSubset(pairs, 2, ([a, b]) => {
      const z = cand[a] & cand[b];
      if (countBits(z) !== 1 || cand[a] === cand[b]) return;
      if (pivotSize === 2 ? (z & xyz) !== 0 : (cand[a] | cand[b]) !== xyz) return;
      for (const cell of PEERS[a]) {
        if (cell === b || cell === pivot || !PEERS[b].includes(cell)) continue;
        if (pivotSize === 3 && !PEERS[pivot].includes(cell)) continue;
        changed = remove(board, cell, z) || changed;
      }
    });
  }
  return changed;
}

function forEachSubset(cells: number[], size: 2 | 3, visit: (subset: number[]) => void) {
  for (let a = 0; a < cells.length; a++) {
    for (let b = a + 1; b < cells.length; b++) {
      if (size === 2) visit([cells[a], cells[b]]);
      else for (let c = b + 1; c < cells.length; c++) visit([cells[a], cells[b], cells[c]]);
    }
  }
}

type Technique = (board: Board) => boolean;

/** What each level adds. A technique says whether it ruled anything out. */
export const TECHNIQUES: { name: string; level: Level; apply: Technique }[] = [
  { name: 'locked candidates', level: 2, apply: lockedCandidates },
  { name: 'naked pairs', level: 2, apply: (board) => nakedSubsets(board, 2) },
  { name: 'hidden pairs', level: 2, apply: (board) => hiddenSubsets(board, 2) },
  { name: 'naked triples', level: 3, apply: (board) => nakedSubsets(board, 3) },
  { name: 'hidden triples', level: 3, apply: (board) => hiddenSubsets(board, 3) },
  { name: 'X-wing', level: 3, apply: (board) => fish(board, 2) },
  { name: 'swordfish', level: 4, apply: (board) => fish(board, 3) },
  { name: 'XY-wing', level: 4, apply: (board) => wings(board, 2) },
  { name: 'XYZ-wing', level: 4, apply: (board) => wings(board, 3) },
];

/**
 * Solves a puzzle the way a person would, without guessing, using techniques up to `maxLevel`.
 * Every step is forced, so a puzzle this solves has exactly one solution. The level in the result is
 * the one the puzzle needs, because a technique is only tried when all the easier ones are stuck.
 */
export function solveWithLogic(puzzle: Grid, maxLevel: Level = 4, without?: string): LogicResult {
  const techniques = TECHNIQUES.filter(({ name, level }) => level <= maxLevel && name !== without);
  const board = createBoard(puzzle);
  let level: Level = 1;
  for (;;) {
    const single = findSingle(board);
    if (single) {
      place(board, ...single);
      continue;
    }
    const used = techniques.find(({ apply }) => apply(board));
    if (!used) return { solved: board.grid.every(Boolean), level, grid: board.grid };
    if (used.level > level) level = used.level;
  }
}
