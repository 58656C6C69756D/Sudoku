import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { AppStateProvider } from '../state/AppStateProvider';
import { ThemeProvider } from '../state/ThemeProvider';
import { useTheme } from '../theme';
import { UpdateProvider } from '../update/UpdateProvider';

/** Puts the home screen under the daily puzzle when the widget opens it, so that going back leads there. */
export const unstable_settings = { anchor: 'index' };

SplashScreen.preventAutoHideAsync();

const hideSplash = () => {
  SplashScreen.hideAsync();
};

export default function RootLayout() {
  return (
    <AppStateProvider onReady={hideSplash}>
      <ThemeProvider>
        <UpdateProvider>
          <Screens />
        </UpdateProvider>
      </ThemeProvider>
    </AppStateProvider>
  );
}

function Screens() {
  const theme = useTheme();
  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: theme.background },
          headerTintColor: theme.ink,
          headerTitleAlign: 'center',
          headerShadowVisible: false,
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: theme.background },
        }}>
        <Stack.Screen name="index" options={{ title: 'Sudoku', headerShown: false }} />
        <Stack.Screen name="levels" options={{ title: 'New game' }} />
        <Stack.Screen name="overview" options={{ title: 'Overview' }} />
        <Stack.Screen name="daily" options={{ title: 'Daily puzzle' }} />
        <Stack.Screen name="game" options={{ title: '' }} />
        <Stack.Screen name="settings" options={{ title: 'Settings' }} />
      </Stack>
    </>
  );
}
