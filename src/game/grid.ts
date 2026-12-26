/** Cells are numbered 0–80, left to right and top to bottom. 0 means an empty cell. */
export type Grid = number[];

/** Candidate digits are stored as a bitmask: bit 0 is the digit 1, bit 8 is the digit 9. */
export const ALL_DIGITS = 0x1ff;

export const bit = (digit: number) => 1 << (digit - 1);
export const hasDigit = (mask: number, digit: number) => (mask & bit(digit)) !== 0;

export const rowOf = (cell: number) => Math.floor(cell / 9);
export const colOf = (cell: number) => cell % 9;
export const boxOf = (cell: number) => Math.floor(rowOf(cell) / 3) * 3 + Math.floor(colOf(cell) / 3);

/** The 9 rows, then the 9 columns, then the 9 boxes. */
export const UNITS: number[][] = [];
for (const unitOf of [rowOf, colOf, boxOf]) {
  for (let u = 0; u < 9; u++) {
    UNITS.push(Array.from({ length: 81 }, (_, cell) => cell).filter((cell) => unitOf(cell) === u));
  }
}

/** For each cell, the 20 other cells that share a row, column or box with it. */
export const PEERS: number[][] = Array.from({ length: 81 }, (_, cell) =>
  Array.from({ length: 81 }, (_, other) => other).filter(
    (other) =>
      other !== cell &&
      (rowOf(other) === rowOf(cell) || colOf(other) === colOf(cell) || boxOf(other) === boxOf(cell)),
  ),
);

export function countBits(mask: number): number {
  let count = 0;
  for (; mask; mask &= mask - 1) count++;
  return count;
}

/** The digit in a mask that holds exactly one. */
export const onlyDigit = (mask: number) => 32 - Math.clz32(mask);

/** The cells of every row, column and box that a move completed, or none. */
export function newlyCompleted(before: Grid, after: Grid, solution: Grid): number[] {
  const isComplete = (values: Grid) => (unit: number[]) => unit.every((cell) => values[cell] === solution[cell]);
  const units = UNITS.filter(isComplete(after)).filter((unit) => !isComplete(before)(unit));
  return [...new Set(units.flat())];
}

/** Cells whose digit is repeated in their row, column or box. */
export function findConflicts(values: Grid): Set<number> {
  const conflicts = new Set<number>();
  for (let cell = 0; cell < 81; cell++) {
    if (values[cell] && PEERS[cell].some((peer) => values[peer] === values[cell])) conflicts.add(cell);
  }
  return conflicts;
}
