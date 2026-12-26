import { DailyDifficulty, DailyResults, DateKey, MAX_ERRORS, medalForErrors } from '../game/daily';
import { DIFFICULTIES, Difficulty, Puzzle } from '../game/generator';
import { bit, Grid, hasDigit, PEERS } from '../game/grid';

/** A classic game and the daily puzzle can be in progress at the same time. */
export type Mode = 'classic' | 'daily';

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
  /** Wrong digits entered so far. Undoing or erasing one doesn't take it back. */
  errors: number;
  /** How many of those were made in the current try, and which try it is. Only the daily puzzle has retries. */
  tryErrors: number;
  tries: number;
  status: 'playing' | 'solved' | 'failed';
};

export type DifficultyStats = { solved: number; bestSeconds: number | null };
export type Stats = Record<Difficulty, DifficultyStats>;

/** 0 is off, then light, medium and strong. */
export type Vibration = 0 | 1 | 2 | 3;
export type Settings = { showMistakes: boolean; highlightMatches: boolean; vibration: Vibration };

export type AppState = {
  games: Record<Mode, Game | null>;
  daily: DailyResults;
  stats: Stats;
  settings: Settings;
};

export type Move =
  | { type: 'select'; cell: number }
  | { type: 'digit'; digit: number }
  | { type: 'erase' }
  | { type: 'undo' }
  | { type: 'toggleNotes' }
  | { type: 'tick' };

export type Action =
  | { type: 'restore'; state: AppState }
  | { type: 'startClassic'; difficulty: Difficulty; puzzle: Puzzle }
  | { type: 'startDaily'; date: DateKey; difficulty: DailyDifficulty; puzzle: Puzzle }
  | { type: 'retryDaily'; today: DateKey }
  | { type: 'play'; mode: Mode; move: Move }
  | { type: 'newDay'; today: DateKey }
  | { type: 'changeSettings'; settings: Partial<Settings> }
  | { type: 'resetStats' };

const emptyStats = () =>
  Object.fromEntries(DIFFICULTIES.map((level) => [level, { solved: 0, bestSeconds: null }])) as Stats;

export const initialState: AppState = {
  games: { classic: null, daily: null },
  daily: {},
  stats: emptyStats(),
  settings: { showMistakes: true, highlightMatches: true, vibration: 1 },
};

export const isInProgress = (game: Game | null): game is Game => game?.status === 'playing';

function createGame(difficulty: Difficulty, { puzzle, solution }: Puzzle, date: DateKey | null): Game {
  return {
    difficulty,
    date,
    puzzle,
    solution,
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
    case 'tick':
      return { ...game, seconds: game.seconds + 1 };
  }
}

function statusOf(game: Game): Game['status'] {
  if (game.date !== null && game.tryErrors > MAX_ERRORS) return 'failed';
  return game.values.every((value, cell) => value === game.solution[cell]) ? 'solved' : 'playing';
}

/** Ends a game and records it: a medal for the daily puzzle, or statistics for a classic game. */
function finish(state: AppState, mode: Mode, finished: Game): AppState {
  const { date, difficulty, errors, seconds, tries, status } = finished;
  const games = { ...state.games, [mode]: { ...finished, selected: null } };
  if (date !== null) {
    const medal = status === 'solved' ? medalForErrors(errors) : 'failed';
    // Only startDaily sets a date, and it takes only the daily levels.
    const result = { medal, errors, seconds, tries, difficulty: difficulty as DailyDifficulty };
    return { ...state, games, daily: { ...state.daily, [date]: result } };
  }
  const { solved, bestSeconds } = state.stats[difficulty];
  const best = Math.min(seconds, bestSeconds ?? Infinity);
  return { ...state, games, stats: { ...state.stats, [difficulty]: { solved: solved + 1, bestSeconds: best } } };
}

function play(state: AppState, mode: Mode, move: Move): AppState {
  const before = state.games[mode];
  if (!isInProgress(before)) return state;
  const game = applyMove(before, move);
  if (game === before) return state;
  const status = statusOf(game);
  if (status !== 'playing') return finish(state, mode, { ...game, status });
  return { ...state, games: { ...state.games, [mode]: game } };
}

/** A daily puzzle that was started but not solved by the end of its day has failed. */
function endPastDaily(state: AppState, today: DateKey): AppState {
  const game = state.games.daily;
  if (!isInProgress(game) || game.date === null || game.date >= today) return state;
  return finish(state, 'daily', { ...game, status: 'failed' });
}

/** Clears the board for another try at today's failed puzzle. Its mistakes and time still count. */
function retryDaily(state: AppState, today: DateKey): AppState {
  const failed = state.games.daily;
  if (failed?.status !== 'failed' || failed.date !== today) return state;
  const { [today]: _, ...daily } = state.daily;
  const { errors, seconds, tries } = failed;
  const game = { ...createGame(failed.difficulty, failed, today), errors, seconds, tries: tries + 1 };
  return { ...state, daily, games: { ...state.games, daily: game } };
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'restore':
      return action.state;
    case 'startClassic': {
      const classic = createGame(action.difficulty, action.puzzle, null);
      return { ...state, games: { ...state.games, classic } };
    }
    case 'startDaily': {
      const { date, difficulty, puzzle } = action;
      // There is one puzzle a day, though it can be retried.
      if (state.daily[date] || state.games.daily?.date === date) return state;
      const ended = endPastDaily(state, date);
      return { ...ended, games: { ...ended.games, daily: createGame(difficulty, puzzle, date) } };
    }
    case 'retryDaily':
      return retryDaily(state, action.today);
    case 'play':
      return play(state, action.mode, action.move);
    case 'newDay':
      return endPastDaily(state, action.today);
    case 'changeSettings':
      return { ...state, settings: { ...state.settings, ...action.settings } };
    case 'resetStats':
      return { ...state, stats: emptyStats() };
  }
}
