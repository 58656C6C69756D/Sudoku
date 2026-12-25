import { ALL_DIGITS, bit, countBits, Grid, onlyDigit, PEERS, UNITS } from './grid';

/**
 * How advanced the reasoning has to be to finish a puzzle:
 * 1. naked and hidden singles
 * 2. locked candidates, naked pairs and hidden pairs
 * 3. naked triples, X-wings and XY-wings
 */
export type Level = 1 | 2 | 3;

export type LogicResult = { solved: boolean; level: Level; grid: Grid };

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

/** Two digits that fit only in the same two cells of a unit rule out everything else there. */
function hiddenPairs(board: Board): boolean {
  let changed = false;
  for (const unit of UNITS) {
    for (let a = 1; a <= 8; a++) {
      const cellsA = unit.filter((cell) => board.cand[cell] & bit(a));
      if (cellsA.length !== 2) continue;
      for (let b = a + 1; b <= 9; b++) {
        const cellsB = unit.filter((cell) => board.cand[cell] & bit(b));
        if (cellsB.length !== 2 || cellsB[0] !== cellsA[0] || cellsB[1] !== cellsA[1]) continue;
        const others = ALL_DIGITS & ~(bit(a) | bit(b));
        for (const cell of cellsA) changed = remove(board, cell, others) || changed;
      }
    }
  }
  return changed;
}

/** A digit limited to the same two columns in two rows can't be elsewhere in those columns, and vice versa. */
function xWings(board: Board): boolean {
  let changed = false;
  for (const [base, cover] of [[0, 9], [9, 0]]) {
    for (let digit = 1; digit <= 9; digit++) {
      const spots = UNITS.slice(base, base + 9).map((unit) =>
        unit.flatMap((cell, index) => (board.cand[cell] & bit(digit) ? [index] : [])),
      );
      for (let a = 0; a < 8; a++) {
        if (spots[a].length !== 2) continue;
        for (let b = a + 1; b < 9; b++) {
          if (spots[b].length !== 2 || spots[b][0] !== spots[a][0] || spots[b][1] !== spots[a][1]) continue;
          for (const index of spots[a]) {
            UNITS[cover + index].forEach((cell, line) => {
              if (line !== a && line !== b) changed = remove(board, cell, bit(digit)) || changed;
            });
          }
        }
      }
    }
  }
  return changed;
}

/**
 * A pivot cell with candidates XY sees one cell with XZ and another with YZ. Whichever digit the pivot
 * takes, one of the other two is Z, so a cell that sees both of those can't be Z.
 */
function xyWings(board: Board): boolean {
  const { cand } = board;
  let changed = false;
  for (let pivot = 0; pivot < 81; pivot++) {
    if (countBits(cand[pivot]) !== 2) continue;
    const wings = PEERS[pivot].filter(
      (cell) => countBits(cand[cell]) === 2 && countBits(cand[cell] & cand[pivot]) === 1,
    );
    forEachSubset(wings, 2, ([a, b]) => {
      const z = cand[a] & cand[b] & ~cand[pivot];
      if (!z || (cand[a] & cand[pivot]) === (cand[b] & cand[pivot])) return;
      for (const cell of PEERS[a]) {
        if (cell !== b && PEERS[b].includes(cell)) changed = remove(board, cell, z) || changed;
      }
    });
    if (changed) return true;
  }
  return false;
}

function forEachSubset(cells: number[], size: 2 | 3, visit: (subset: number[]) => void) {
  for (let a = 0; a < cells.length; a++) {
    for (let b = a + 1; b < cells.length; b++) {
      if (size === 2) visit([cells[a], cells[b]]);
      else for (let c = b + 1; c < cells.length; c++) visit([cells[a], cells[b], cells[c]]);
    }
  }
}

/**
 * Solves a puzzle the way a person would, without guessing, using techniques up to `maxLevel`.
 * Every step is forced, so a puzzle this solves has exactly one solution.
 */
export function solveWithLogic(puzzle: Grid, maxLevel: Level = 3): LogicResult {
  const board = createBoard(puzzle);
  let level: Level = 1;
  for (;;) {
    const single = findSingle(board);
    if (single) {
      place(board, ...single);
    } else if (maxLevel >= 2 && (lockedCandidates(board) || nakedSubsets(board, 2) || hiddenPairs(board))) {
      if (level < 2) level = 2;
    } else if (maxLevel >= 3 && (nakedSubsets(board, 3) || xWings(board) || xyWings(board))) {
      level = 3;
    } else {
      return { solved: board.grid.every(Boolean), level, grid: board.grid };
    }
  }
}

/** An empty cell that can be worked out right now from the digits on the board, if there is one. */
export function findNextCell(values: Grid): number | null {
  return findSingle(createBoard(values))?.[0] ?? null;
}
