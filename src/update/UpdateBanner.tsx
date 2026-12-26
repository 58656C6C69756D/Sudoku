import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '../components/IconButton';
import { useAppState } from '../state/AppStateProvider';
import { useTheme } from '../theme';
import { CAN_INSTALL, useUpdate } from './UpdateProvider';

/** Tells about a new version below the current screen, so it never covers a puzzle. Android can install it from here. */
export function UpdateBanner() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useAppState();
  const { update, asking, later, progress, failed, install, cancel } = useUpdate();
  const { updateMessages, skippedVersion } = state.settings;

  if (!update) return null;
  const loading = progress !== null;
  // A download that was started in the settings shows up here too, whatever is turned off.
  const mentioned = asking && updateMessages && skippedVersion !== update.version;
  if (!mentioned && !loading && !failed) return null;

  let title = `Version ${update.version} is available`;
  if (loading) title = `Downloading version ${update.version}, ${Math.floor(progress * 100)}%`;
  else if (failed) title = 'The update failed';

  const close = () => {
    cancel();
    // Canceling a download goes back to the offer.
    if (!loading) later();
  };

  return (
    <Animated.View
      entering={FadeInDown}
      style={{ paddingBottom: insets.bottom + 8, paddingHorizontal: 12 }}>
      <View style={[styles.banner, { backgroundColor: theme.surface }]}>
        <View style={styles.text}>
          <Text
            accessibilityLiveRegion={loading ? 'none' : 'polite'}
            numberOfLines={2}
            style={[styles.title, { color: theme.ink }]}>
            {title}
          </Text>
          {loading ? (
            <View style={[styles.track, { backgroundColor: theme.line }]}>
              <View style={[styles.done, { backgroundColor: theme.accent, width: `${progress * 100}%` }]} />
            </View>
          ) : failed ? (
            <Text style={[styles.detail, { color: theme.muted }]}>Check your internet connection</Text>
          ) : (
            <Text
              accessibilityRole="button"
              suppressHighlighting
              onPress={() => dispatch({ type: 'changeSettings', settings: { skippedVersion: update.version } })}
              style={[styles.detail, { color: theme.muted }]}>
              Don&apos;t show again
            </Text>
          )}
        </View>
        {CAN_INSTALL && !loading ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={6}
            onPress={install}
            style={({ pressed }) => [styles.install, { backgroundColor: theme.accent, opacity: pressed ? 0.7 : 1 }]}>
            <Text maxFontSizeMultiplier={1.3} style={[styles.installLabel, { color: theme.background }]}>
              {failed ? 'Try again' : 'Install'}
            </Text>
          </Pressable>
        ) : null}
        <IconButton icon="x" label={loading ? 'Cancel the download' : 'Close'} onPress={close} />
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
    borderRadius: 20,
    paddingLeft: 16,
    paddingRight: 4,
    paddingVertical: 6,
  },
  text: { flex: 1, minHeight: 44, justifyContent: 'center' },
  title: { fontSize: 15, fontWeight: '600' },
  detail: { fontSize: 14, lineHeight: 20, paddingTop: 2, paddingBottom: 4, alignSelf: 'flex-start' },
  track: { height: 4, borderRadius: 2, marginTop: 8, overflow: 'hidden' },
  done: { height: 4, borderRadius: 2 },
  install: { minHeight: 36, borderRadius: 18, paddingHorizontal: 16, justifyContent: 'center' },
  installLabel: { fontSize: 15, fontWeight: '600' },
});
