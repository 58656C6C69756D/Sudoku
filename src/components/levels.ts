import type { Difficulty } from '../game/generator';
import { mix } from '../color';
import { Theme, useTheme } from '../theme';

type LevelLook = { background: string; text: string; detail: string; clue: string; empty: string; mark: string };

/** From light and calm to dark and intense, in shades of the chosen color. */
function createLooks({ dark, hard, expert }: Theme): Record<Difficulty, LevelLook> {
  const white = '#FFFFFF';
  const black = '#18181B';
  const strong = (background: string, clue: string): LevelLook => ({
    background,
    text: white,
    detail: mix(background, white, 0.86),
    clue,
    empty: mix(background, white, 0.14),
    mark: white,
  });
  return {
    // The lighter levels are toned down in the dark theme so they don't glare, and master is lifted off the background.
    easy: dark ? soft(mix(hard, black, 0.72), white, mix(hard, white, 0.4)) : soft(mix(hard, white, 0.87), mix(hard, black, 0.7), mix(hard, white, 0.35)),
    medium: dark ? soft(mix(hard, black, 0.45), white, mix(hard, white, 0.55)) : soft(mix(hard, white, 0.66), mix(hard, black, 0.75), hard),
    hard: strong(hard, white),
    expert: strong(expert, mix(expert, white, 0.6)),
    master: {
      background: dark ? '#24242E' : '#17171F',
      text: white,
      detail: '#D3D3DC',
      clue: '#71717F',
      empty: dark ? '#383844' : '#2B2B36',
      mark: '#F5B921',
    },
  };
}

const soft = (background: string, text: string, clue: string): LevelLook => ({
  background,
  text,
  detail: mix(text, background, 0.2),
  clue,
  empty: mix(background, clue, 0.18),
  mark: text,
});

const looks = new Map<Theme, Record<Difficulty, LevelLook>>();

export function useLevelLooks(): Record<Difficulty, LevelLook> {
  const theme = useTheme();
  const known = looks.get(theme);
  if (known) return known;
  const created = createLooks(theme);
  looks.set(theme, created);
  return created;
}

export const LEVEL_DETAILS: Record<Difficulty, string> = {
  easy: 'Plenty of clues',
  medium: 'Fewer clues',
  hard: 'Look for pairs',
  expert: 'Triples and X-wings',
  master: 'Swordfish and XY-wings',
};
