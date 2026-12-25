import { bit } from '../game/grid';
import { Action, AppState, initialState, reducer } from '../state/reducer';

const puzzle = [...'530070000600195000098000060800060003400803001700020006060000280000419005000080079'].map(Number);
const solution = [...'534678912672195348198342567859761423426853791713924856961537284287419635345286179'].map(Number);

const run = (state: AppState, ...actions: Action[]) => actions.reduce(reducer, state);
const started = run(initialState, { type: 'start', difficulty: 'easy', puzzle: { puzzle, solution } });
const select = (cell: number): Action => ({ type: 'select', cell });
const digit = (value: number): Action => ({ type: 'digit', digit: value });

const solve = (state: AppState, skip = -1) =>
  solution.reduce(
    (s, value, cell) => (puzzle[cell] || cell === skip ? s : run(s, select(cell), digit(value))),
    state,
  );

test('enters a digit, and entering it again clears it', () => {
  const entered = run(started, select(2), digit(4));
  expect(entered.game!.values[2]).toBe(4);
  expect(run(entered, digit(4)).game!.values[2]).toBe(0);
});

test('never changes the given digits', () => {
  const state = run(started, select(0), digit(9), { type: 'erase' });
  expect(state.game!.values).toEqual(puzzle);
  expect(state.game!.history).toHaveLength(0);
});

test('writing a digit clears its notes nearby, and undo brings them back', () => {
  const noted = run(started, { type: 'toggleNotes' }, select(3), digit(4), digit(6), { type: 'toggleNotes' });
  expect(noted.game!.notes[3]).toBe(bit(4) | bit(6));
  const written = run(noted, select(2), digit(4));
  expect(written.game!.notes[3]).toBe(bit(6));
  const undone = run(written, { type: 'undo' });
  expect(undone.game!.values[2]).toBe(0);
  expect(undone.game!.notes[3]).toBe(bit(4) | bit(6));
});

test('a solved game is recorded once, with its time', () => {
  const won = solve(run(started, { type: 'tick' }, { type: 'tick' }));
  expect(won.game!.solved).toBe(true);
  expect(won.stats.easy).toEqual({ solved: 1, bestSeconds: 2 });
  expect(run(won, { type: 'tick' }, { type: 'undo' }, select(2), digit(1))).toBe(won);
});

test('a full board with a mistake is not solved', () => {
  const full = run(solve(started, 2), select(2), digit(1));
  expect(full.game!.values.every(Boolean)).toBe(true);
  expect(full.game!.solved).toBe(false);
  expect(run(full, digit(4)).game!.solved).toBe(true);
});

test('hints fill the selected cell, then find cells alone, and never set a best time', () => {
  const first = run(started, select(2), { type: 'hint' });
  expect(first.game!.values[2]).toBe(4);
  let state = first;
  while (!state.game!.solved) state = run(state, { type: 'hint' });
  expect(state.game!.values).toEqual(solution);
  expect(state.stats.easy).toEqual({ solved: 1, bestSeconds: null });
});

test('a hint corrects a wrong digit', () => {
  const state = run(started, select(2), digit(1), { type: 'hint' });
  expect(state.game!.values[2]).toBe(4);
});
