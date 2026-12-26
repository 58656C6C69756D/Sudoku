import { PropsWithChildren, useEffect } from 'react';
import { Appearance, Platform, useColorScheme } from 'react-native';

import { ThemeContext, THEMES } from '../theme';
import { useAppState } from './AppStateProvider';

/** Applies the theme and color settings to the app, and to the parts the phone draws, such as switches. */
export function ThemeProvider({ children }: PropsWithChildren) {
  const { theme: setting, color } = useAppState().state.settings;
  const phone = useColorScheme() === 'dark' ? 'dark' : 'light';

  useEffect(() => {
    if (Platform.OS !== 'web') Appearance.setColorScheme(setting === 'system' ? 'auto' : setting);
  }, [setting]);

  return <ThemeContext value={THEMES[setting === 'system' ? phone : setting][color]}>{children}</ThemeContext>;
}
