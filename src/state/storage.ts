import AsyncStorage from '@react-native-async-storage/async-storage';

import { AppState, initialState } from './reducer';

/** Change this key if the saved shape changes in a way that older saves don't fit. */
const KEY = 'sudoku/v1';

export async function loadState(): Promise<AppState> {
  try {
    const saved = await AsyncStorage.getItem(KEY);
    if (!saved) return initialState;
    const { game, stats, settings } = JSON.parse(saved) as AppState;
    return {
      game,
      stats: { ...initialState.stats, ...stats },
      settings: { ...initialState.settings, ...settings },
    };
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
