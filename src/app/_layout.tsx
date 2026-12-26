import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';

import { AppStateProvider } from '../state/AppStateProvider';
import { ThemeProvider } from '../state/ThemeProvider';
import { useTheme } from '../theme';
import { BannerHeight } from '../update/BannerHeight';
import { UpdateBanner } from '../update/UpdateBanner';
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
  const [bannerHeight, setBannerHeight] = useState(0);
  return (
    <>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <View style={[styles.screen, { backgroundColor: theme.background }]}>
        <BannerHeight value={bannerHeight}>
          {/* With the banner below, the screens don't reach the phone's bottom edge. This measures that again. */}
          <SafeAreaProvider initialMetrics={initialWindowMetrics} style={styles.screen}>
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
              <Stack.Screen name="statistics" options={{ title: 'Statistics' }} />
              <Stack.Screen name="settings" options={{ title: 'Settings' }} />
            </Stack>
          </SafeAreaProvider>
        </BannerHeight>
        <View onLayout={(event) => setBannerHeight(event.nativeEvent.layout.height)}>
          <UpdateBanner />
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
