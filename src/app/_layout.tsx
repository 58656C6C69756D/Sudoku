import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';

import { AppStateProvider } from '../state/AppStateProvider';
import { useTheme } from '../theme';

SplashScreen.preventAutoHideAsync();

const hideSplash = () => {
  SplashScreen.hideAsync();
};

export default function RootLayout() {
  const theme = useTheme();
  return (
    <AppStateProvider onReady={hideSplash}>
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
    </AppStateProvider>
  );
}
