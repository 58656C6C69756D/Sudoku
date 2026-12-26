import { createContext, use } from 'react';

import { Hex, mix } from './color';

type ColorLook = { name: string; light: Hex; dark: Hex; expert?: Hex; warm?: boolean };

/**
 * The colors to choose from in the settings. White text has to be readable on the light one, and
 * the dark one has to be readable on a dark background. Warm ones are too close to the red of a
 * wrong digit, so mistakes are amber with them.
 */
export const COLORS = {
  blue: { name: 'Blue', light: '#2456E6', dark: '#93B4FF', expert: '#5733AE' },
  violet: { name: 'Violet', light: '#6D3FD4', dark: '#C3A8FF' },
  pink: { name: 'Pink', light: '#C2257E', dark: '#FF9BD0', warm: true },
  red: { name: 'Red', light: '#D0262F', dark: '#FF9494', warm: true },
  green: { name: 'Green', light: '#15803D', dark: '#7EDB9C' },
  teal: { name: 'Teal', light: '#0B7285', dark: '#67D4E6' },
} satisfies Record<string, ColorLook>;

export type ColorName = keyof typeof COLORS;

const light = {
  dark: false,
  background: '#FFFFFF',
  /** Cards and grouped rows. */
  surface: '#F4F4F5',
  pressed: '#E7E7EA',
  ink: '#18181B',
  muted: '#62626B',
  line: '#DCDCE0',
  /** The board's frame and the lines between its boxes. */
  boardLine: '#3F3F46',
  related: '#F4F4F5',
  error: '#C81E27',
  errorBackground: '#FDE3E3',
  /** The band behind the streak's days in the calendar. */
  streak: '#FFE2C4',
  scrim: 'rgba(24, 24, 27, 0.45)',
};

const dark: typeof light = {
  dark: true,
  background: '#0F0F11',
  surface: '#1C1C20',
  pressed: '#2A2A30',
  ink: '#F4F4F5',
  muted: '#A3A3AD',
  line: '#34343B',
  boardLine: '#85858F',
  related: '#1C1C20',
  error: '#FF8F8F',
  errorBackground: '#4A1E21',
  streak: '#4D2E12',
  scrim: 'rgba(0, 0, 0, 0.65)',
};

function createTheme(isDark: boolean, color: ColorLook) {
  const base = isDark ? dark : light;
  const warmErrors = isDark
    ? { error: '#FFC266', errorBackground: '#4A3310' }
    : { error: '#9A4B00', errorBackground: '#FFE9BF' };
  return {
    ...base,
    ...(color.warm ? warmErrors : null),
    /** The chosen color: buttons, hearts and the digits the player wrote. */
    accent: isDark ? color.dark : color.light,
    selected: mix(color.light, base.background, isDark ? 0.45 : 0.74),
    match: mix(color.light, base.background, isDark ? 0.74 : 0.87),
    /** The backgrounds of the hard and expert levels, which the others are mixed from. */
    hard: color.light,
    expert: color.expert ?? mix(color.light, '#000000', 0.45),
  };
}

export type Theme = ReturnType<typeof createTheme>;

const createThemes = (isDark: boolean) =>
  Object.fromEntries(Object.entries(COLORS).map(([name, color]) => [name, createTheme(isDark, color)])) as Record<
    ColorName,
    Theme
  >;

export const THEMES = { light: createThemes(false), dark: createThemes(true) };

/** Set by ThemeProvider from the theme and color settings. */
export const ThemeContext = createContext<Theme>(THEMES.light.blue);

export const useTheme = () => use(ThemeContext);
