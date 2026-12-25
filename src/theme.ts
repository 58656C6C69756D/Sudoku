import { useColorScheme } from 'react-native';

const light = {
  dark: false,
  background: '#E6EEEA',
  surface: '#FFFFFF',
  ink: '#12312B',
  muted: '#536A63',
  /** Digits the player wrote, and the main buttons. */
  accent: '#0A6E53',
  onAccent: '#FFFFFF',
  /** The highlighter: the selected cell and whatever is switched on. */
  marker: '#FFD057',
  onMarker: '#12312B',
  match: '#FFEDB8',
  related: '#EDF4F0',
  thinLine: '#BCCDC6',
  error: '#BE2D1B',
  errorBackground: '#FBDDD7',
  scrim: 'rgba(8, 28, 23, 0.55)',
};

export type Theme = typeof light;

const dark: Theme = {
  dark: true,
  background: '#0B1916',
  surface: '#132824',
  ink: '#E4F1EC',
  muted: '#94ADA5',
  accent: '#63D3AC',
  onAccent: '#08201A',
  marker: '#F2BE3E',
  onMarker: '#12231F',
  match: '#4B431F',
  related: '#1B3630',
  thinLine: '#31514A',
  error: '#FF9384',
  errorBackground: '#53251F',
  scrim: 'rgba(0, 0, 0, 0.65)',
};

export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);
