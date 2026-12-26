import { currentStreak } from '../game/daily';
import { bit, newlyCompleted } from '../game/grid';
import {
  Action,
  AppState,
  canTakeHint,
  classicGames,
  GameId,
  initialState,
  Move,
  reducer,
  resultsToShow,
} from '../state/reducer';
import { ratingScale, rangeAfterDrag, summarize } from '../state/history';
import { readV3, upgradeV1, upgradeV2 } from '../state/storage';

jest.mock('@react-native-async-storage/async-storage', () => ({}));

const puzzle = [...'530070000600195000098000060800060003400803001700020006060000280000419005000080079'].map(Number);
const solution = [...'534678912672195348198342567859761423426853791713924856961537284287419635345286179'].map(Number);

const puzzles = { puzzle, solution };
const day = '2026-12-26';

const id = 'game';
const run = (state: AppState, ...actions: Action[]) => actions.reduce(reducer, state);
const playOn = (today: string, state: AppState, game: GameId, ...moves: Move[]) =>
  run(state, ...moves.map((move): Action => ({ type: 'play', id: game, move, today })));
const play = (state: AppState, game: GameId, ...moves: Move[]) => playOn(day, state, game, ...moves);

const startClassic = (game: GameId, replaces?: GameId): Action => ({
  type: 'startClassic',
  id: game,
  difficulty: 'normal',
  puzzle: puzzles,
  replaces,
});
const startDaily: Action = { type: 'startDaily', date: day, difficulty: 'master', puzzle: puzzles };
const classic = run(initialState, startClassic(id));
const daily = run(initialState, startDaily);
const select = (cell: number): Move => ({ type: 'select', cell });
const digit = (value: number): Move => ({ type: 'digit', digit: value });

/** Enters a wrong digit in the third cell, where 4 is right, as many times as asked. */
const makeErrors = (state: AppState, game: GameId, count: number) =>
  Array.from({ length: count }).reduce<AppState>(
    (s) => play(s, game, select(2), digit(1), { type: 'undo' }),
    state,
  );

const solve = (state: AppState, game: GameId, skip = -1) =>
  solution.reduce(
    (s, value, cell) => (cell === skip || s.games[game].values[cell] === value ? s : play(s, game, select(cell), digit(value))),
    state,
  );

test('enters a digit, and entering it again clears it', () => {
  const entered = play(classic, id, select(2), digit(4));
  expect(entered.games[id].values[2]).toBe(4);
  expect(play(entered, id, digit(4)).games[id].values[2]).toBe(0);
});

test('never changes the given digits', () => {
  const { games } = play(classic, id, select(0), digit(9), { type: 'erase' });
  expect(games[id].values).toEqual(puzzle);
  expect(games[id].history).toHaveLength(0);
});

test('writing a digit clears its notes nearby, and undo brings them back', () => {
  const noted = play(classic, id, { type: 'toggleNotes' }, select(3), digit(4), digit(6), {
    type: 'toggleNotes',
  });
  expect(noted.games[id].notes[3]).toBe(bit(4) | bit(6));
  const written = play(noted, id, select(2), digit(4));
  expect(written.games[id].notes[3]).toBe(bit(6));
  const undone = play(written, id, { type: 'undo' });
  expect(undone.games[id].values[2]).toBe(0);
  expect(undone.games[id].notes[3]).toBe(bit(4) | bit(6));
  expect(undone.games[id].errors).toBe(0);
});

test('a solved classic game is recorded once, with its time', () => {
  const won = solve(play(classic, id, { type: 'tick' }, { type: 'tick' }), id);
  expect(won.games[id].status).toBe('solved');
  expect(won.stats.normal).toEqual({ solved: 1, bestSeconds: 2 });
  expect(won.daily).toEqual({});
  expect(play(won, id, { type: 'tick' }, { type: 'undo' }, select(2), digit(1))).toBe(won);
});

test('a full board with a mistake is not solved', () => {
  const full = play(solve(classic, id, 2), id, select(2), digit(1));
  expect(full.games[id].values.every(Boolean)).toBe(true);
  expect(full.games[id].status).toBe('playing');
  expect(play(full, id, digit(4)).games[id].status).toBe('solved');
});

test.each([
  [0, 'gold'],
  [1, 'silver'],
  [2, 'bronze'],
])('a daily puzzle solved with %i mistakes gets %s', (errors, medal) => {
  const won = solve(makeErrors(daily, day, errors), day);
  expect(won.daily).toEqual({ [day]: { medal, errors, seconds: 0, tries: 1, onTime: true, difficulty: 'master' } });
  expect(won.stats).toEqual(initialState.stats);
});

test('a puzzle solved after its day gets a medal but is not on time', () => {
  const won = solution.reduce(
    (s, value, cell) => (puzzle[cell] ? s : playOn('2026-12-27', s, day, select(cell), digit(value))),
    daily,
  );
  expect(won.daily[day]).toMatchObject({ medal: 'gold', onTime: false });
});

test('losing the last heart fails the daily puzzle', () => {
  const failed = play(makeErrors(daily, day, 2), day, select(2), digit(1));
  expect(failed.games[day].status).toBe('failed');
  expect(failed.daily[day]).toMatchObject({ medal: 'failed', onTime: false });
});

test('a retry starts with an empty board and adds to the mistakes and time', () => {
  const failed = makeErrors(play(daily, day, { type: 'tick' }, select(3), digit(6)), day, 3);
  const retried = run(failed, startDaily);
  expect(retried.daily).toEqual({});
  expect(retried.games[day]).toMatchObject({ status: 'playing', values: puzzle, errors: 3, tryErrors: 0, seconds: 1 });

  expect(solve(retried, day).daily[day]).toMatchObject({ medal: 'iron', errors: 3, tries: 2 });

  const twoMore = makeErrors(retried, day, 2);
  expect(twoMore.games[day].status).toBe('playing');
  expect(solve(twoMore, day).daily[day]).toMatchObject({ medal: 'iron', errors: 5, seconds: 1, tries: 2 });
  expect(makeErrors(retried, day, 3).daily[day]).toMatchObject({ medal: 'failed', errors: 6, tries: 2 });
});

test('a daily puzzle in progress or solved is not started over', () => {
  expect(run(daily, startDaily)).toBe(daily);
  const won = solve(daily, day);
  expect(run(won, startDaily)).toBe(won);
});

test('an unfinished puzzle shows as not solved from the next day, and can still be continued', () => {
  expect(resultsToShow(daily, day)).toEqual({});
  expect(resultsToShow(daily, '2026-12-27')[day].medal).toBe('failed');
  expect(daily.games[day].status).toBe('playing');
});

test('games are kept apart, listed newest first, and one can make room for another', () => {
  const three = run(daily, startClassic('a'), startClassic('b'), startClassic('c'));
  expect(classicGames(three).map(([game]) => game)).toEqual(['c', 'b', 'a']);
  const played = play(three, 'b', select(2), digit(4));
  expect(played.games.a).toBe(three.games.a);
  expect(played.games[day]).toBe(daily.games[day]);
  expect(classicGames(run(three, startClassic('d', 'b'))).map(([game]) => game)).toEqual(['d', 'c', 'a']);
  expect(classicGames(solve(three, 'a')).map(([game]) => game)).toEqual(['c', 'b']);
});

test('a save from version 0.1.0 is kept', () => {
  const { date, errors, tryErrors, tries, status, ...old } = play(classic, id, select(2), digit(4)).games[id];
  const state = upgradeV1({
    game: { ...old, solved: false, hints: 1 },
    stats: classic.stats,
    settings: { haptics: false },
  });
  expect(classicGames(state)).toEqual([
    ['saved', { ...old, date: null, errors: 0, tryErrors: 0, tries: 1, status: 'playing' }],
  ]);
  expect(state.settings).toEqual({ ...initialState.settings, vibration: 0 });
});

test('a save from version 0.2.0 is kept, with its streak', () => {
  const result = { errors: 0, seconds: 60, tries: 1, difficulty: 'hard' } as const;
  const settings = { vibration: 2 } as const;
  const state = upgradeV2({
    games: { classic: classic.games[id], daily: daily.games[day] },
    daily: { '2026-12-24': { ...result, medal: 'failed' }, '2026-12-25': { ...result, medal: 'gold' } },
    stats: classic.stats,
    settings,
  });
  expect(state.games).toEqual({ saved: classic.games[id], [day]: daily.games[day] });
  expect(currentStreak(state.daily, day)).toBe(1);
  expect(state.daily['2026-12-24'].onTime).toBe(false);
});

test('easy and medium from before version 0.5.0 become normal', () => {
  const { normal, ...others } = initialState.stats;
  const medium = { solved: 7, bestSeconds: 300 };
  const old = {
    ...classic,
    games: { a: { ...classic.games[id], difficulty: 'easy' }, b: { ...classic.games[id], difficulty: 'medium' } },
    stats: { easy: { solved: 9, bestSeconds: 90 }, medium, ...others },
  };
  const state = readV3(old as unknown as AppState);
  expect(Object.values(state.games).map((game) => game.difficulty)).toEqual(['normal', 'normal']);
  expect(state.stats).toMatchObject({ ...others, normal: medium });
  // Reading it again after it was saved changes nothing.
  expect(readV3(JSON.parse(JSON.stringify(state)) as AppState)).toEqual(state);
});

test('a move completes the rows, columns and boxes it fills correctly', () => {
  const before = [...solution];
  before[0] = 0;
  const cells = newlyCompleted(before, solution, solution);
  // The top left cell's row, column and box share some cells.
  expect(cells).toHaveLength(21);
  expect(cells).toContain(8);
  expect(newlyCompleted(before, [(solution[0] % 9) + 1, ...solution.slice(1)], solution)).toEqual([]);
  expect(newlyCompleted(solution, solution, solution)).toEqual([]);
});

test('a hint fills in the selected cell for two hearts, which undo does not give back', () => {
  const hinted = play(daily, day, select(2), { type: 'hint' });
  expect(hinted.games[day]).toMatchObject({ errors: 2, tryErrors: 2, hints: 1, selected: 2 });
  expect(hinted.games[day].values[2]).toBe(solution[2]);
  expect(play(hinted, day, { type: 'undo' }).games[day]).toMatchObject({ values: puzzle, errors: 2 });
  // One heart is left, which isn't enough for another.
  expect(canTakeHint(hinted.games[day])).toBe(false);
  expect(play(hinted, day, { type: 'hint' }).games[day]).toBe(hinted.games[day]);
  expect(solve(hinted, day).daily[day]).toMatchObject({ medal: 'bronze', errors: 2, hints: 1 });
});

test('without a cell to fill in selected, a hint chooses one', () => {
  const given = puzzle.findIndex(Boolean);
  const { values, selected } = play(classic, id, select(given), { type: 'hint' }).games[id];
  expect(puzzle[selected!]).toBe(0);
  expect(values[selected!]).toBe(solution[selected!]);
});

test('a classic game with a hint is solved, but its time is no record', () => {
  const hinted = play(classic, id, { type: 'hint' });
  expect(hinted.games[id]).toMatchObject({ tryErrors: 2, hints: 1 });
  expect(solve(hinted, id).stats.normal).toEqual({ solved: 1, bestSeconds: null });
});

test('losing the last heart fails a classic game, and a retry starts it over with new hearts', () => {
  const failed = makeErrors(play(classic, id, { type: 'tick' }), id, 3);
  expect(failed.games[id].status).toBe('failed');
  expect(failed.stats).toEqual(classic.stats);
  expect(classicGames(failed)).toEqual([]);
  const retried = run(failed, { type: 'retryClassic', id });
  expect(retried.games[id]).toMatchObject({ status: 'playing', values: puzzle, tryErrors: 0, seconds: 1, tries: 2 });
  expect(run(retried, { type: 'retryClassic', id })).toBe(retried);
});

test('a classic game from before hearts, with too many mistakes for them, gets new ones', () => {
  const old = { ...classic.games[id], errors: 6, tryErrors: 6 };
  const state = upgradeV2({ games: { classic: old, daily: null }, daily: {}, stats: classic.stats, settings: { vibration: 2 } });
  expect(state.games.saved.tryErrors).toBe(0);
});

test('a retry keeps the hints of earlier tries', () => {
  const failed = makeErrors(play(daily, day, select(2), { type: 'hint' }), day, 1);
  expect(failed.daily[day]).toMatchObject({ medal: 'failed', errors: 3, hints: 1 });
  expect(run(failed, startDaily).games[day]).toMatchObject({ errors: 3, tryErrors: 0, hints: 1 });
});

test('a custom game keeps its rating, which is offered again, and sets no best time', () => {
  const puzzle = { ...puzzles, rating: 5.4 };
  const custom = run(initialState, { type: 'startClassic', id, difficulty: 'custom', puzzle });
  expect(custom.games[id].rating).toBe(5.4);
  expect(custom.settings.customRating).toBe(5.4);
  expect(solve(play(custom, id, { type: 'tick' }), id).stats.custom).toEqual({ solved: 1, bestSeconds: null });
  const failed = makeErrors(custom, id, 3);
  expect(run(failed, { type: 'retryClassic', id }).games[id].rating).toBe(5.4);
});

test('a daily puzzle keeps its rating when it is tried again', () => {
  const puzzle = { ...puzzles, rating: 3.8 };
  const failed = makeErrors(run(initialState, { ...startDaily, puzzle } as Action), day, 3);
  expect(run(failed, { ...startDaily, puzzle: failed.games[day] } as Action).games[day].rating).toBe(3.8);
});

test('every solved puzzle with a rating goes into the history, with its day, time and hearts', () => {
  const rated = { ...puzzles, rating: 3.8 };
  const started = run(initialState, { ...startDaily, puzzle: rated } as Action, {
    ...startClassic(id),
    puzzle: { ...puzzles, rating: 1.7 },
  } as Action);
  const first = solve(makeErrors(play(started, day, { type: 'tick' }), day, 1), day);
  const both = solve(play(first, id, { type: 'hint' }), id);
  expect(both.history).toEqual([
    { rating: 3.8, day, seconds: 1, hearts: 2, hints: undefined, tries: 1, daily: true },
    { rating: 1.7, day, seconds: 0, hearts: 1, hints: 1, tries: 1, daily: false },
  ]);
  expect(readV3(JSON.parse(JSON.stringify(both))).history).toHaveLength(2);
  expect(run(both, { type: 'resetStats' }).history).toEqual([]);
});

test('failed puzzles and ones without a rating stay out of the history', () => {
  const rated = run(initialState, { ...startClassic(id), puzzle: { ...puzzles, rating: 1.7 } } as Action);
  expect(makeErrors(rated, id, 3).history).toEqual([]);
  expect(solve(classic, id).history).toEqual([]);
  const { history, ...old } = initialState;
  expect(readV3(old as AppState).history).toEqual([]);
});

test('sums up the history, where a time with hints is no best time', () => {
  const solve = { day, daily: false, tries: 1 };
  const summary = summarize([
    { ...solve, rating: 2, seconds: 100, hearts: 2 },
    { ...solve, rating: 2.5, seconds: 50, hearts: 1, hints: 1 },
  ]);
  expect(summary).toEqual({ averageSeconds: 75, bestSeconds: 100, averageHearts: 1.5 });
  expect(summarize([])).toBeNull();
});

test('the scale of ratings reaches the hardest solved puzzle', () => {
  const solve = { day, daily: false, seconds: 1, hearts: 3, tries: 1 };
  expect(ratingScale([])).toEqual({ from: 1.5, to: 4.2 });
  expect(ratingScale([{ ...solve, rating: 5.4 }, { ...solve, rating: 2 }])).toEqual({ from: 1.5, to: 5.4 });
});

test('the ends of the rating range stop at each other', () => {
  const range = { from: 2, to: 3 };
  expect(rangeAfterDrag(range, 'from', 2.5)).toEqual({ from: 2.5, to: 3 });
  expect(rangeAfterDrag(range, 'from', 3.4)).toEqual({ from: 3, to: 3 });
  expect(rangeAfterDrag(range, 'to', 1.6)).toEqual({ from: 2, to: 2 });
});

test('a puzzle solved in a later try keeps the hearts of that try', () => {
  const rated = run(initialState, { ...startClassic(id), puzzle: { ...puzzles, rating: 1.7 } } as Action);
  const retried = run(makeErrors(rated, id, 3), { type: 'retryClassic', id });
  expect(solve(makeErrors(retried, id, 1), id).history).toMatchObject([{ hearts: 2, tries: 2 }]);
});

test('a game from before 0.6.0 that went on without hearts has one left', () => {
  const old = { ...daily, games: { [day]: { ...daily.games[day], errors: 3, tryErrors: 3 } } };
  const { games } = readV3(old);
  expect(games[day]).toMatchObject({ errors: 3, tryErrors: 2 });
  expect(play({ ...old, games }, day, select(2), digit(4)).games[day].status).toBe('playing');
});

test('a classic game can be removed, and a daily puzzle can not', () => {
  const both = run(daily, startClassic(id));
  expect(run(both, { type: 'removeClassic', id }).games).toEqual(daily.games);
  expect(run(both, { type: 'removeClassic', id: day })).toBe(both);
});
