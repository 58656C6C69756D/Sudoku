import type { Difficulty } from '../game/generator';
import { useTheme } from '../theme';

type LevelLook = { background: string; text: string; detail: string; clue: string; empty: string; mark: string };

/** From light and calm to dark and intense. The daily medals' ribbons follow the same colors. */
const LIGHT: Record<Difficulty, LevelLook> = {
  easy: { background: '#E3F0FF', text: '#12305A', detail: '#3F5F8A', clue: '#5B9BF0', empty: '#CADFF9', mark: '#12305A' },
  medium: { background: '#B5D3FF', text: '#0E2B5C', detail: '#2C4B80', clue: '#2F6BEF', empty: '#9DC1F6', mark: '#0E2B5C' },
  hard: { background: '#2F66E6', text: '#FFFFFF', detail: '#E2EAFF', clue: '#FFFFFF', empty: '#4C7DEE', mark: '#FFFFFF' },
  expert: { background: '#5733AE', text: '#FFFFFF', detail: '#E3D9FF', clue: '#B79CF5', empty: '#6A47C2', mark: '#FFFFFF' },
  master: { background: '#17171F', text: '#FFFFFF', detail: '#D3D3DC', clue: '#71717F', empty: '#2B2B36', mark: '#F5B921' },
};

/** The lighter levels are toned down so they don't glare, and master is lifted off the background. */
const DARK: Record<Difficulty, LevelLook> = {
  ...LIGHT,
  easy: { background: '#21384F', text: '#E3F0FF', detail: '#B4CBE4', clue: '#7DB2F5', empty: '#2F4B68', mark: '#FFFFFF' },
  medium: { background: '#214B87', text: '#EAF2FF', detail: '#C4D8F7', clue: '#8DB9FF', empty: '#305F9F', mark: '#FFFFFF' },
  master: { ...LIGHT.master, background: '#24242E', empty: '#383844' },
};

export const useLevelLooks = () => (useTheme().dark ? DARK : LIGHT);

export const LEVEL_DETAILS: Record<Difficulty, string> = {
  easy: 'Plenty of clues',
  medium: 'Fewer clues',
  hard: 'Look for pairs',
  expert: 'Triples and X-wings',
  master: 'Swordfish and XY-wings',
};
