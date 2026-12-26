import { mix } from '../color';
import { DIFFICULTY_NAMES } from '../format';
import type { Difficulty } from '../game/puzzles';
import { levelOf } from '../game/ratings';
import { Theme, useTheme } from '../theme';

type LevelLook = { background: string; text: string; detail: string; clue: string; empty: string; mark: string };

/** From light and calm to dark and intense, in shades of the chosen color. */
function createLooks({ dark, hard, expert, surface, ink, muted, line, accent }: Theme): Record<Difficulty, LevelLook> {
  const white = '#FFFFFF';
  const black = '#18181B';
  const strong = (background: string, clue: string, mark = white): LevelLook => ({
    background,
    text: white,
    detail: mix(background, white, 0.86),
    clue,
    empty: mix(background, white, 0.14),
    mark,
  });
  return {
    // The lightest level is toned down in the dark theme so it doesn't glare, and master is lifted off the background.
    normal: dark
      ? soft(mix(hard, black, 0.6), white, mix(hard, white, 0.45))
      : soft(mix(hard, white, 0.8), mix(hard, black, 0.7), mix(hard, white, 0.2)),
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
    // Not a step on the scale, so it has no color of its own.
    custom: { background: surface, text: ink, detail: muted, clue: mix(line, muted, 0.35), empty: line, mark: accent },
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
  normal: 'One step at a time',
  hard: 'Digits locked to a line',
  expert: 'Pairs and X-wings',
  master: 'Swordfish and XY-wings',
  custom: 'Choose the rating yourself',
};

/** What a rating asks for, and which level it belongs to. */
export function describeRating(rating: number): { name: string; detail: string } {
  const level = levelOf(rating);
  if (level) return { name: DIFFICULTY_NAMES[level], detail: LEVEL_DETAILS[level] };
  const name = 'Above master';
  if (rating < 6.2) return { name, detail: 'Rectangles and rare patterns' };
  return { name, detail: rating < 8 ? 'Long chains of logic' : 'Chains that branch' };
}
