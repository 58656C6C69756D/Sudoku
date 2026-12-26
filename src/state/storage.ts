import AsyncStorage from '@react-native-async-storage/async-storage';

import type { DailyResult, DateKey } from '../game/daily';
import { AppState, Game, initialState, Settings, Stats } from './reducer';

/** Change this key if the saved shape changes in a way that older saves don't fit. */
const KEY = 'sudoku/v3';
const V2_KEY = 'sudoku/v2';
const V1_KEY = 'sudoku/v1';

/** What version 0.1.0 saved. */
type V1State = {
  game: (Omit<Game, 'date' | 'errors' | 'tryErrors' | 'tries' | 'status'> & { solved: boolean; hints: number }) | null;
  stats: Partial<Stats>;
  settings: Pick<Settings, 'showMistakes' | 'highlightMatches'> & { haptics: boolean };
};

/** What version 0.2.0 saved. It could solve a daily puzzle only on its own day. */
type V2State = {
  games: { classic: Game | null; daily: Game | null };
  daily: Record<DateKey, Omit<DailyResult, 'onTime'>>;
  stats: Partial<Stats>;
  settings: Omit<Settings, 'theme'>;
};

const complete = (state: Partial<AppState>, stats: Partial<Stats>, settings: Partial<Settings>): AppState => ({
  ...initialState,
  ...state,
  stats: { ...initialState.stats, ...stats },
  settings: { ...initialState.settings, ...settings },
});

export function upgradeV1({ game, stats, settings }: V1State): AppState {
  const { haptics, ...kept } = settings;
  const games: AppState['games'] = {};
  if (game && !game.solved) {
    const { solved, hints, ...rest } = game;
    games.saved = { ...rest, date: null, errors: 0, tryErrors: 0, tries: 1, status: 'playing' };
  }
  return complete({ games }, stats, haptics ? kept : { ...kept, vibration: 0 });
}

export function upgradeV2({ games: old, daily, stats, settings }: V2State): AppState {
  const games: AppState['games'] = {};
  if (old.classic?.status === 'playing') games.saved = old.classic;
  if (old.daily?.status === 'playing' && old.daily.date) games[old.daily.date] = old.daily;
  const results = Object.entries(daily).map(([day, result]) => [day, { ...result, onTime: result.medal !== 'failed' }]);
  return complete({ games, daily: Object.fromEntries(results) }, stats, settings);
}

export async function loadState(): Promise<AppState> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) {
      const state = JSON.parse(saved) as AppState;
      return complete(state, state.stats, state.settings);
    }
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
