import type { Difficulty, Puzzle } from '../game/generator';
import { bit, Grid, hasDigit, PEERS } from '../game/grid';
import { findNextCell } from '../game/solver';

type CellChange = { cell: number; value: number; notes: number };

export type Game = Puzzle & {
  difficulty: Difficulty;
  values: Grid;
  /** A bitmask of pencilled digits for each cell. */
  notes: number[];
  selected: number | null;
  notesMode: boolean;
  /** For each move, what the changed cells held before it. */
  history: CellChange[][];
  seconds: number;
  hints: number;
  solved: boolean;
};

export type DifficultyStats = { solved: number; bestSeconds: number | null };
export type Stats = Record<Difficulty, DifficultyStats>;
export type Settings = { showMistakes: boolean; highlightMatches: boolean; haptics: boolean };

export type AppState = { game: Game | null; stats: Stats; settings: Settings };

export type Action =
  | { type: 'restore'; state: AppState }
  | { type: 'start'; difficulty: Difficulty; puzzle: Puzzle }
  | { type: 'select'; cell: number }
  | { type: 'digit'; digit: number }
  | { type: 'erase' }
  | { type: 'undo' }
  | { type: 'hint' }
  | { type: 'toggleNotes' }
  | { type: 'tick' }
  | { type: 'setSetting'; setting: keyof Settings; value: boolean }
  | { type: 'resetStats' };

const emptyStats = (): Stats => ({
  easy: { solved: 0, bestSeconds: null },
  medium: { solved: 0, bestSeconds: null },
  hard: { solved: 0, bestSeconds: null },
  expert: { solved: 0, bestSeconds: null },
});

export const initialState: AppState = {
  game: null,
  stats: emptyStats(),
  settings: { showMistakes: true, highlightMatches: true, haptics: true },
};

export const isInProgress = (game: Game | null): game is Game => game !== null && !game.solved;

function startGame(difficulty: Difficulty, { puzzle, solution }: Puzzle): Game {
  return {
    difficulty,
    puzzle,
    solution,
    values: [...puzzle],
    notes: new Array(81).fill(0),
    selected: null,
    notesMode: false,
    history: [],
    seconds: 0,
    hints: 0,
    solved: false,
  };
}

/** Changes cells and records what they held, so that one undo takes the whole move back. */
function applyMove(game: Game, changes: CellChange[]): Game {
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
  return applyMove(game, changes);
}

function enterDigit(game: Game, digit: number): Game {
  const cell = game.selected;
  if (cell === null || game.puzzle[cell]) return game;
  const value = game.values[cell];
  if (game.notesMode) {
    return value ? game : applyMove(game, [{ cell, value: 0, notes: game.notes[cell] ^ bit(digit) }]);
  }
  return value === digit ? erase(game) : writeDigit(game, cell, digit);
}

function erase(game: Game): Game {
  const cell = game.selected;
  if (cell === null || game.puzzle[cell] || !(game.values[cell] || game.notes[cell])) return game;
  return applyMove(game, [{ cell, value: 0, notes: 0 }]);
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

/** Fills the selected cell if it isn't right yet. Otherwise it picks a cell that logic gives next. */
function hint(game: Game): Game {
  const isWrong = (cell: number) => game.values[cell] !== game.solution[cell];
  const correctSoFar = game.values.map((value, cell) => (isWrong(cell) ? 0 : value));
  const cell =
    game.selected !== null && isWrong(game.selected)
      ? game.selected
      : (findNextCell(correctSoFar) ?? game.values.findIndex((_, i) => isWrong(i)));
  if (cell < 0) return game;
  return { ...writeDigit(game, cell, game.solution[cell]), selected: cell, hints: game.hints + 1 };
}

/** Games finished with hints count as solved, but only games without hints can set a best time. */
function recordWin(stats: Stats, game: Game): Stats {
  const { solved, bestSeconds } = stats[game.difficulty];
  const best = game.hints > 0 ? bestSeconds : Math.min(game.seconds, bestSeconds ?? Infinity);
  return { ...stats, [game.difficulty]: { solved: solved + 1, bestSeconds: best } };
}

function playMove(state: AppState, move: (game: Game) => Game): AppState {
  if (!isInProgress(state.game)) return state;
  const game = move(state.game);
  if (game === state.game) return state;
  if (game.values.some((value, cell) => value !== game.solution[cell])) return { ...state, game };
  return { ...state, game: { ...game, solved: true, selected: null }, stats: recordWin(state.stats, game) };
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'restore':
      return action.state;
    case 'start':
      return { ...state, game: startGame(action.difficulty, action.puzzle) };
    case 'select':
      return playMove(state, (game) =>
        game.selected === action.cell ? game : { ...game, selected: action.cell },
      );
    case 'digit':
      return playMove(state, (game) => enterDigit(game, action.digit));
    case 'erase':
      return playMove(state, erase);
    case 'undo':
      return playMove(state, undo);
    case 'hint':
      return playMove(state, hint);
    case 'toggleNotes':
      return playMove(state, (game) => ({ ...game, notesMode: !game.notesMode }));
    case 'tick':
      return playMove(state, (game) => ({ ...game, seconds: game.seconds + 1 }));
    case 'setSetting':
      return { ...state, settings: { ...state.settings, [action.setting]: action.value } };
    case 'resetStats':
      return { ...state, stats: emptyStats() };
  }
}
