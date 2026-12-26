import AsyncStorage from '@react-native-async-storage/async-storage';

import { AppState, Game, initialState, Settings } from './reducer';

/** Change this key if the saved shape changes in a way that older saves don't fit. */
const KEY = 'sudoku/v2';
const V1_KEY = 'sudoku/v1';

/** What version 0.1.0 saved. */
type V1State = {
  game: (Omit<Game, 'date' | 'errors' | 'tryErrors' | 'tries' | 'status'> & { solved: boolean; hints: number }) | null;
  stats: AppState['stats'];
  settings: Omit<Settings, 'vibration'> & { haptics: boolean };
};

export function upgradeV1({ game, stats, settings }: V1State): AppState {
  const { haptics, ...kept } = settings;
  let classic: Game | null = null;
  if (game && !game.solved) {
    const { solved, hints, ...rest } = game;
    classic = { ...rest, date: null, errors: 0, tryErrors: 0, tries: 1, status: 'playing' };
  }
  return {
    ...initialState,
    games: { classic, daily: null },
    stats: { ...initialState.stats, ...stats },
    settings: { ...initialState.settings, ...kept, vibration: haptics ? 1 : 0 },
  };
}

export async function loadState(): Promise<AppState> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (saved) {
      const state = JSON.parse(saved) as AppState;
      return {
        ...initialState,
        ...state,
        stats: { ...initialState.stats, ...state.stats },
        settings: { ...initialState.settings, ...state.settings },
      };
    }
    const old = await AsyncStorage.getItem(V1_KEY);
    return old ? upgradeV1(JSON.parse(old) as V1State) : initialState;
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
