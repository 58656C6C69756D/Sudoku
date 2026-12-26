import AsyncStorage from '@react-native-async-storage/async-storage';

import { DailyResult, DateKey, HEARTS } from '../game/daily';
import type { Difficulty } from '../game/puzzles';
import { AppState, DifficultyStats, Game, initialState, Settings, Stats } from './reducer';

/** Change this key if the saved shape changes in a way that older saves don't fit. */
const KEY = 'sudoku/v3';
const V2_KEY = 'sudoku/v2';
const V1_KEY = 'sudoku/v1';

/** What version 0.1.0 saved. */
type V1State = {
  game: (Omit<Game, 'date' | 'errors' | 'tryErrors' | 'tries' | 'status'> & { solved: boolean; hints: number }) | null;
  stats: Partial<Stats>;
  settings: { haptics: boolean };
};

/** What version 0.2.0 saved. It could solve a daily puzzle only on its own day. */
type V2State = {
  games: { classic: Game | null; daily: Game | null };
  daily: Record<DateKey, Omit<DailyResult, 'onTime'>>;
  stats: Partial<Stats>;
  settings: Pick<Settings, 'vibration'>;
};

/**
 * Classic games had no hearts before 0.4.0. One with more mistakes than hearts gets a fresh set.
 * Before 0.6.0 a game went on without any hearts until the next mistake, so now it has one left.
 */
const withHearts = (games: AppState['games']): AppState['games'] =>
  Object.fromEntries(
    Object.entries(games).map(([id, game]) => {
      if (game.status !== 'playing' || game.tryErrors < HEARTS) return [id, game];
      return [id, { ...game, tryErrors: game.tryErrors > HEARTS ? 0 : HEARTS - 1 }];
    }),
  );

/** Before 0.5.0 there were levels called easy and medium. Both became normal, and only medium's statistics carry over. */
const renamed: Record<string, Difficulty> = { easy: 'normal', medium: 'normal' };

const withLevels = (games: AppState['games']): AppState['games'] =>
  Object.fromEntries(
    Object.entries(games).map(([id, game]) => [id, { ...game, difficulty: renamed[game.difficulty] ?? game.difficulty }]),
  );

type OldStats = Partial<Stats> & { medium?: DifficultyStats };

const complete = (state: Partial<AppState>, { medium, ...stats }: OldStats, settings: Partial<Settings>): AppState => ({
  ...initialState,
  ...state,
  games: withLevels(withHearts(state.games ?? {})),
  stats: { ...initialState.stats, ...(medium && { normal: medium }), ...stats },
  settings: { ...initialState.settings, ...settings },
});

export function upgradeV1({ game, stats, settings }: V1State): AppState {
  const games: AppState['games'] = {};
  if (game && !game.solved) {
    const { solved, hints, ...rest } = game;
    games.saved = { ...rest, date: null, errors: 0, tryErrors: 0, tries: 1, status: 'playing' };
  }
  return complete({ games }, stats, settings.haptics ? {} : { vibration: 0 });
}

export function upgradeV2({ games: old, daily, stats, settings }: V2State): AppState {
  const games: AppState['games'] = {};
  if (old.classic?.status === 'playing') games.saved = old.classic;
  if (old.daily?.status === 'playing' && old.daily.date) games[old.daily.date] = old.daily;
  const results = Object.entries(daily).map(([day, result]) => [day, { ...result, onTime: result.medal !== 'failed' }]);
  return complete({ games, daily: Object.fromEntries(results) }, stats, { vibration: settings.vibration });
}

export const readV3 = (state: AppState): AppState => complete(state, state.stats, state.settings);

export async function loadState(): Promise<AppState> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) return readV3(JSON.parse(saved) as AppState);
    const v2 = await AsyncStorage.getItem(V2_KEY);
    if (v2) return upgradeV2(JSON.parse(v2) as V2State);
    const v1 = await AsyncStorage.getItem(V1_KEY);
    return v1 ? upgradeV1(JSON.parse(v1) as V1State) : initialState;
  } catch (error) {
    console.warn('Could not read the saved game', error);
    return initialState;
  }
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
  } catch (error) {
    console.warn('Could not save the game', error);
  }
}
