import { bit } from '../game/grid';
import { Action, AppState, initialState, Mode, Move, reducer } from '../state/reducer';
import { upgradeV1 } from '../state/storage';

jest.mock('@react-native-async-storage/async-storage', () => ({}));

const puzzle = [...'530070000600195000098000060800060003400803001700020006060000280000419005000080079'].map(Number);
const solution = [...'534678912672195348198342567859761423426853791713924856961537284287419635345286179'].map(Number);

const puzzles = { puzzle, solution };
const day = '2026-12-26';

const run = (state: AppState, ...actions: Action[]) => actions.reduce(reducer, state);
const play = (state: AppState, mode: Mode, ...moves: Move[]) =>
  run(state, ...moves.map((move): Action => ({ type: 'play', mode, move })));

const classic = run(initialState, { type: 'startClassic', difficulty: 'easy', puzzle: puzzles });
const daily = run(initialState, { type: 'startDaily', date: day, difficulty: 'master', puzzle: puzzles });
const select = (cell: number): Move => ({ type: 'select', cell });
const digit = (value: number): Move => ({ type: 'digit', digit: value });

/** Enters a wrong digit in the third cell, where 4 is right, as many times as asked. */
const makeErrors = (state: AppState, mode: Mode, count: number) =>
  Array.from({ length: count }).reduce<AppState>(
    (s) => play(s, mode, select(2), digit(1), { type: 'undo' }),
    state,
  );

const solve = (state: AppState, mode: Mode, skip = -1) =>
  solution.reduce(
    (s, value, cell) => (puzzle[cell] || cell === skip ? s : play(s, mode, select(cell), digit(value))),
    state,
  );

test('enters a digit, and entering it again clears it', () => {
  const entered = play(classic, 'classic', select(2), digit(4));
  expect(entered.games.classic!.values[2]).toBe(4);
  expect(play(entered, 'classic', digit(4)).games.classic!.values[2]).toBe(0);
});

test('never changes the given digits', () => {
  const { games } = play(classic, 'classic', select(0), digit(9), { type: 'erase' });
  expect(games.classic!.values).toEqual(puzzle);
  expect(games.classic!.history).toHaveLength(0);
});

test('writing a digit clears its notes nearby, and undo brings them back', () => {
  const noted = play(classic, 'classic', { type: 'toggleNotes' }, select(3), digit(4), digit(6), {
    type: 'toggleNotes',
  });
  expect(noted.games.classic!.notes[3]).toBe(bit(4) | bit(6));
  const written = play(noted, 'classic', select(2), digit(4));
  expect(written.games.classic!.notes[3]).toBe(bit(6));
  const undone = play(written, 'classic', { type: 'undo' });
  expect(undone.games.classic!.values[2]).toBe(0);
  expect(undone.games.classic!.notes[3]).toBe(bit(4) | bit(6));
  expect(undone.games.classic!.errors).toBe(0);
});

test('a solved classic game is recorded once, with its time', () => {
  const won = solve(play(classic, 'classic', { type: 'tick' }, { type: 'tick' }), 'classic');
  expect(won.games.classic!.status).toBe('solved');
  expect(won.stats.easy).toEqual({ solved: 1, bestSeconds: 2 });
  expect(won.daily).toEqual({});
  expect(play(won, 'classic', { type: 'tick' }, { type: 'undo' }, select(2), digit(1))).toBe(won);
});

test('a full board with a mistake is not solved', () => {
  const full = play(solve(classic, 'classic', 2), 'classic', select(2), digit(1));
  expect(full.games.classic!.values.every(Boolean)).toBe(true);
  expect(full.games.classic!.status).toBe('playing');
  expect(play(full, 'classic', digit(4)).games.classic!.status).toBe('solved');
});

test('mistakes never end a classic game', () => {
  expect(makeErrors(classic, 'classic', 9).games.classic!.status).toBe('playing');
});

test.each([
  [0, 'gold'],
  [1, 'silver'],
  [2, 'bronze'],
  [3, 'bronze'],
])('a daily puzzle solved with %i mistakes gets %s', (errors, medal) => {
  const won = solve(makeErrors(daily, 'daily', errors), 'daily');
  expect(won.daily).toEqual({ [day]: { medal, errors, seconds: 0, tries: 1, difficulty: 'master' } });
  expect(won.stats).toEqual(initialState.stats);
});

test('a fourth mistake fails the daily puzzle, and no other can be started that day', () => {
  const failed = play(makeErrors(daily, 'daily', 3), 'daily', select(2), digit(1));
  expect(failed.games.daily!.status).toBe('failed');
  expect(failed.daily[day].medal).toBe('failed');
  expect(run(failed, { type: 'startDaily', date: day, difficulty: 'master', puzzle: puzzles })).toBe(failed);
});

test('a retry starts with an empty board and adds to the mistakes and time', () => {
  const failed = makeErrors(play(daily, 'daily', { type: 'tick' }, select(3), digit(6)), 'daily', 4);
  const retried = run(failed, { type: 'retryDaily', today: day });
  expect(retried.daily).toEqual({});
  expect(retried.games.daily).toMatchObject({ status: 'playing', values: puzzle, errors: 4, tryErrors: 0, seconds: 1 });

  const threeMore = makeErrors(retried, 'daily', 3);
  expect(threeMore.games.daily!.status).toBe('playing');
  expect(solve(threeMore, 'daily').daily[day]).toMatchObject({ medal: 'iron', errors: 7, seconds: 1, tries: 2 });
  expect(makeErrors(retried, 'daily', 4).daily[day]).toMatchObject({ medal: 'failed', errors: 8, tries: 2 });
  expect(run(retried, { type: 'newDay', today: '2026-12-27' }).daily[day].medal).toBe('failed');
});

test('only a failed puzzle from today can be retried', () => {
  expect(run(daily, { type: 'retryDaily', today: day })).toBe(daily);
  const failed = makeErrors(daily, 'daily', 4);
  expect(run(failed, { type: 'retryDaily', today: '2026-12-27' })).toBe(failed);
});

test('a daily puzzle left unfinished fails when the next day comes', () => {
  expect(run(daily, { type: 'newDay', today: day })).toBe(daily);
  expect(run(daily, { type: 'newDay', today: '2026-12-27' }).daily[day].medal).toBe('failed');
  expect(run(initialState, { type: 'newDay', today: day }).daily).toEqual({});
});

test('the daily puzzle and a classic game are kept apart', () => {
  const both = run(daily, { type: 'startClassic', difficulty: 'hard', puzzle: puzzles });
  const played = play(both, 'classic', select(2), digit(4));
  expect(played.games.daily).toBe(daily.games.daily);
});

test('a save from version 0.1.0 is kept', () => {
  const { date, errors, tryErrors, tries, status, ...old } = play(classic, 'classic', select(2), digit(4)).games.classic!;
  const state = upgradeV1({
    game: { ...old, solved: false, hints: 1 },
    stats: classic.stats,
    settings: { showMistakes: false, highlightMatches: true, haptics: false },
  });
  expect(state.games.classic).toEqual({ ...old, date: null, errors: 0, tryErrors: 0, tries: 1, status: 'playing' });
  expect(state.settings).toEqual({ showMistakes: false, highlightMatches: true, vibration: 0 });
});
