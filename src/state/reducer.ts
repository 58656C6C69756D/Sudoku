import { DailyDifficulty, DailyResults, DateKey, HEARTS, HINT_COST, medalForErrors } from '../game/daily';
import { DIFFICULTIES, Difficulty, Puzzle } from '../game/puzzles';
import { bit, Grid, hasDigit, PEERS } from '../game/grid';
import type { ColorName } from '../theme';
import type { Solve } from './history';

/** A daily puzzle's id is its date. Other games get one that isn't a date. */
export type GameId = string;

/** How many classic games can wait to be continued. */
export const MAX_CLASSIC_GAMES = 3;

type CellChange = { cell: number; value: number; notes: number };

export type Game = Puzzle & {
  difficulty: Difficulty;
  /** The day this is the daily puzzle for, or null in a classic game. */
  date: DateKey | null;
  values: Grid;
  /** A bitmask of pencilled digits for each cell. */
  notes: number[];
  selected: number | null;
  notesMode: boolean;
  /** For each move, what the changed cells held before it. */
  history: CellChange[][];
  seconds: number;
  /** Hearts lost so far: one for each wrong digit and two for each hint. Undo doesn't give them back. */
  errors: number;
  /** Hints taken in all tries. Missing if there were none. */
  hints?: number;
  /** How many of those were lost in the current try, and which try it is. */
  tryErrors: number;
  tries: number;
  status: 'playing' | 'solved' | 'failed';
};

/** Custom games set no best time, because their ratings differ too much. */
export type DifficultyStats = { solved: number; bestSeconds: number | null };
export type Stats = Record<Difficulty, DifficultyStats>;

/** 0 is off, then light, medium and strong. */
export type Vibration = 0 | 1 | 2 | 3;
export type ThemeSetting = 'light' | 'system' | 'dark';
export type Settings = {
  vibration: Vibration;
  theme: ThemeSetting;
  color: ColorName;
  /** Whether games have a button for hints. */
  hints: boolean;
  /** Whether a banner tells about new versions. */
  updateMessages: boolean;
  /** A new version that the person doesn't want to be told about again. */
  skippedVersion: string | null;
  /** The rating last chosen for a custom game. */
  customRating: number;
};

export type AppState = {
  /** Games in progress, oldest first. A finished one stays until the next game starts. */
  games: Record<GameId, Game>;
  daily: DailyResults;
  stats: Stats;
  /** Every solved puzzle with a rating, oldest first, for the statistics screen. */
  history: Solve[];
  settings: Settings;
};

export type Move =
  | { type: 'select'; cell: number }
  | { type: 'digit'; digit: number }
  | { type: 'erase' }
  | { type: 'undo' }
  | { type: 'toggleNotes' }
  | { type: 'hint' }
  | { type: 'tick' };

export type Action =
  | { type: 'restore'; state: AppState }
  | { type: 'startClassic'; id: GameId; difficulty: Difficulty; puzzle: Puzzle; replaces?: GameId }
  | { type: 'retryClassic'; id: GameId }
  | { type: 'removeClassic'; id: GameId }
  | { type: 'startDaily'; date: DateKey; difficulty: DailyDifficulty; puzzle: Puzzle }
  | { type: 'play'; id: GameId; move: Move; today: DateKey }
  | { type: 'changeSettings'; settings: Partial<Settings> }
  | { type: 'resetStats' };

const emptyStats = () =>
  Object.fromEntries(DIFFICULTIES.map((level) => [level, { solved: 0, bestSeconds: null }])) as Stats;

export const initialState: AppState = {
  games: {},
  daily: {},
  stats: emptyStats(),
  history: [],
  settings: {
    vibration: 2,
    theme: 'system',
    color: 'blue',
    hints: false,
    updateMessages: true,
    skippedVersion: null,
    customRating: 5,
  },
};

export const isInProgress = (game: Game | undefined): game is Game => game?.status === 'playing';

/** The classic games to continue, newest first. */
export const classicGames = ({ games }: AppState): [GameId, Game][] =>
  Object.entries(games)
    .filter(([, game]) => game.date === null && isInProgress(game))
    .reverse();

/** The results with past puzzles that were started but not solved, which count as not solved until they are. */
export function resultsToShow({ games, daily }: AppState, today: DateKey): DailyResults {
  const shown = { ...daily };
  for (const { date, difficulty, errors, hints, seconds, tries, status } of Object.values(games)) {
    if (date === null || date >= today || status !== 'playing') continue;
    // Only startDaily sets a date, and it takes only the daily levels.
    shown[date] = { medal: 'failed', errors, hints, seconds, tries, onTime: false, difficulty: difficulty as DailyDifficulty };
  }
  return shown;
}

function createGame(difficulty: Difficulty, { puzzle, solution, rating }: Puzzle, date: DateKey | null): Game {
  return {
    difficulty,
    date,
    puzzle,
    solution,
    rating,
    values: [...puzzle],
    notes: new Array(81).fill(0),
    selected: null,
    notesMode: false,
    history: [],
    seconds: 0,
    errors: 0,
    tryErrors: 0,
    tries: 1,
    status: 'playing',
  };
}

/** Changes cells and records what they held, so that one undo takes the whole move back. */
function changeCells(game: Game, changes: CellChange[]): Game {
  const values = [...game.values];
  const notes = [...game.notes];
  const before = changes.map(({ cell }) => ({ cell, value: values[cell], notes: notes[cell] }));
  for (const change of changes) {
    values[change.cell] = change.value;
    notes[change.cell] = change.notes;
  }
  return { ...game, values, notes, history: [...game.history, before] };
}

/** Writes a digit in a cell and rubs out that digit's notes in the cells it rules out. */
function writeDigit(game: Game, cell: number, digit: number): Game {
  const changes: CellChange[] = [{ cell, value: digit, notes: 0 }];
  for (const peer of PEERS[cell]) {
    if (hasDigit(game.notes[peer], digit)) {
      changes.push({ cell: peer, value: game.values[peer], notes: game.notes[peer] & ~bit(digit) });
    }
  }
  const added = digit === game.solution[cell] ? 0 : 1;
  return { ...changeCells(game, changes), errors: game.errors + added, tryErrors: game.tryErrors + added };
}

function enterDigit(game: Game, digit: number): Game {
  const cell = game.selected;
  if (cell === null || game.puzzle[cell]) return game;
  const value = game.values[cell];
  if (game.notesMode) {
    return value ? game : changeCells(game, [{ cell, value: 0, notes: game.notes[cell] ^ bit(digit) }]);
  }
  return value === digit ? erase(game) : writeDigit(game, cell, digit);
}

function erase(game: Game): Game {
  const cell = game.selected;
  if (cell === null || game.puzzle[cell] || !(game.values[cell] || game.notes[cell])) return game;
  return changeCells(game, [{ cell, value: 0, notes: 0 }]);
}

function undo(game: Game): Game {
  const last = game.history.at(-1);
  if (!last) return game;
  const values = [...game.values];
  const notes = [...game.notes];
  for (const change of last) {
    values[change.cell] = change.value;
    notes[change.cell] = change.notes;
  }
  return { ...game, values, notes, history: game.history.slice(0, -1), selected: last[0].cell };
}

export const heartsLeft = (game: Game) => Math.max(0, HEARTS - game.tryErrors);

/** A hint can't take the last heart, because that would end the game. */
export const canTakeHint = (game: Game) => heartsLeft(game) > HINT_COST;

/** The selected cell if it still needs its digit, or else the cell with the fewest digits to choose from. */
function cellForHint({ selected, values, solution }: Game): number | null {
  const unsolved = (cell: number) => values[cell] !== solution[cell];
  if (selected !== null && unsolved(selected)) return selected;
  const choices = (cell: number) => 9 - new Set(PEERS[cell].map((peer) => values[peer]).filter(Boolean)).size;
  const cells = values.map((_, cell) => cell).filter(unsolved);
  return cells.length ? cells.reduce((best, cell) => (choices(cell) < choices(best) ? cell : best)) : null;
}

function takeHint(game: Game): Game {
  const cell = cellForHint(game);
  if (cell === null || !canTakeHint(game)) return game;
  return {
    ...writeDigit(game, cell, game.solution[cell]),
    selected: cell,
    errors: game.errors + HINT_COST,
    tryErrors: game.tryErrors + HINT_COST,
    hints: (game.hints ?? 0) + 1,
  };
}

function applyMove(game: Game, move: Move): Game {
  switch (move.type) {
    case 'select':
      return game.selected === move.cell ? game : { ...game, selected: move.cell };
    case 'digit':
      return enterDigit(game, move.digit);
    case 'erase':
      return erase(game);
    case 'undo':
      return undo(game);
    case 'toggleNotes':
      return { ...game, notesMode: !game.notesMode };
    case 'hint':
      return takeHint(game);
    case 'tick':
      return { ...game, seconds: game.seconds + 1 };
  }
}

function statusOf(game: Game): Game['status'] {
  if (!heartsLeft(game)) return 'failed';
  return game.values.every((value, cell) => value === game.solution[cell]) ? 'solved' : 'playing';
}

/** Adds a solved puzzle to the history. Games from before 0.5.0 have no rating to list them by. */
function remember(history: Solve[], game: Game, today: DateKey): Solve[] {
  const { rating, date, seconds, hints, tries } = game;
  if (rating === undefined) return history;
  return [...history, { rating, day: today, seconds, hearts: heartsLeft(game), hints, tries, daily: date !== null }];
}

/** Ends a game and records it: a medal for a daily puzzle, or statistics for a classic game. */
function finish(before: AppState, id: GameId, finished: Game, today: DateKey): AppState {
  const { date, difficulty, errors, hints, seconds, tries, status } = finished;
  const state = status === 'solved' ? { ...before, history: remember(before.history, finished, today) } : before;
  const games = { ...state.games, [id]: { ...finished, selected: null } };
  if (date !== null) {
    const medal = status === 'solved' ? medalForErrors(errors) : 'failed';
    const onTime = status === 'solved' && date === today;
    const result = { medal, errors, hints, seconds, tries, onTime, difficulty: difficulty as DailyDifficulty };
    return { ...state, games, daily: { ...state.daily, [date]: result } };
  }
  if (status === 'failed') return { ...state, games };
  const { solved, bestSeconds } = state.stats[difficulty];
  // A time with hints is no record.
  const best = hints || difficulty === 'custom' ? bestSeconds : Math.min(seconds, bestSeconds ?? Infinity);
  return { ...state, games, stats: { ...state.stats, [difficulty]: { solved: solved + 1, bestSeconds: best } } };
}

function play(state: AppState, id: GameId, move: Move, today: DateKey): AppState {
  const before = state.games[id];
  if (!isInProgress(before)) return state;
  const game = applyMove(before, move);
  if (game === before) return state;
  const status = statusOf(game);
  if (status !== 'playing') return finish(state, id, { ...game, status }, today);
  return { ...state, games: { ...state.games, [id]: game } };
}

const withoutFinished = (games: AppState['games']) =>
  Object.fromEntries(Object.entries(games).filter(([, game]) => isInProgress(game)));

/** Starts a failed game over with new hearts. Its clock goes on, so that a retry can't make for a better time. */
function retryClassic(state: AppState, id: GameId): AppState {
  const failed = state.games[id];
  if (failed?.status !== 'failed' || failed.date !== null) return state;
  const { errors, hints, seconds, tries } = failed;
  const game = { ...createGame(failed.difficulty, failed, null), errors, hints, seconds, tries: tries + 1 };
  return { ...state, games: { ...state.games, [id]: game } };
}

/** Removes a game that the player doesn't want to continue. It counts for nothing. */
function removeClassic(state: AppState, id: GameId): AppState {
  const { [id]: removed, ...games } = state.games;
  return removed?.date === null ? { ...state, games } : state;
}

/** Starts a day's puzzle, or starts it over after it failed. Mistakes, hints and time from failed tries still count. */
function startDaily(state: AppState, date: DateKey, difficulty: DailyDifficulty, puzzle: Puzzle): AppState {
  const { [date]: previous, ...daily } = state.daily;
  if (isInProgress(state.games[date]) || (previous && previous.medal !== 'failed')) return state;
  const game = createGame(difficulty, puzzle, date);
  if (previous) {
    game.errors = previous.errors;
    game.hints = previous.hints;
    game.seconds = previous.seconds;
    game.tries = previous.tries + 1;
  }
  return { ...state, daily, games: { ...withoutFinished(state.games), [date]: game } };
}

function startClassic(state: AppState, action: Extract<Action, { type: 'startClassic' }>): AppState {
  const games = withoutFinished(state.games);
  if (action.replaces) delete games[action.replaces];
  const { id, difficulty, puzzle } = action;
  games[id] = createGame(difficulty, puzzle, null);
  if (difficulty !== 'custom' || !puzzle.rating) return { ...state, games };
  return { ...state, games, settings: { ...state.settings, customRating: puzzle.rating } };
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'restore':
      return action.state;
    case 'startClassic':
      return startClassic(state, action);
    case 'retryClassic':
      return retryClassic(state, action.id);
    case 'removeClassic':
      return removeClassic(state, action.id);
    case 'startDaily':
      return startDaily(state, action.date, action.difficulty, action.puzzle);
    case 'play':
      return play(state, action.id, action.move, action.today);
    case 'changeSettings':
      return { ...state, settings: { ...state.settings, ...action.settings } };
    case 'resetStats':
      return { ...state, stats: emptyStats(), history: [] };
  }
}
