import { useColorScheme } from 'react-native';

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
  /** Digits the player wrote. */
  accent: '#2456E6',
  selected: '#C5D5FF',
  match: '#E2EAFF',
  related: '#F4F4F5',
  error: '#C81E27',
  errorBackground: '#FDE3E3',
  scrim: 'rgba(24, 24, 27, 0.45)',
};

export type Theme = typeof light;

const dark: Theme = {
  dark: true,
  background: '#0F0F11',
  surface: '#1C1C20',
  pressed: '#2A2A30',
  ink: '#F4F4F5',
  muted: '#A3A3AD',
  line: '#34343B',
  boardLine: '#85858F',
  accent: '#93B4FF',
  selected: '#2F4888',
  match: '#212D50',
  related: '#1C1C20',
  error: '#FF8F8F',
  errorBackground: '#4A1E21',
  scrim: 'rgba(0, 0, 0, 0.65)',
};

export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);
