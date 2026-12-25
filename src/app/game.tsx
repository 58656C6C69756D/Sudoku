import { Redirect, router, Stack, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Board } from '../components/Board';
import { Button } from '../components/Button';
import { Controls } from '../components/Controls';
import { Dialog } from '../components/Dialog';
import { DIFFICULTY_NAMES, formatTime } from '../format';
import { buzzSuccess, buzzTap } from '../haptics';
import { useAppState } from '../state/AppStateProvider';
import { useTheme } from '../theme';

const MARGIN = 12;
const MAX_BOARD = 620;
/** Room for the header, the line above the board and the controls below it. */
const REST_OF_SCREEN = 260;

export default function GameScreen() {
  const theme = useTheme();
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const [{ game, stats, settings }, dispatch] = useAppState();
  const [paused, setPaused] = useState(false);

  const solved = game?.solved ?? false;
  const running = focused && !paused && !solved;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => dispatch({ type: 'tick' }), 1000);
    return () => clearInterval(timer);
  }, [running, dispatch]);

  // Leaving the app pauses the game, so the clock never runs while the board is out of sight.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'background') setPaused(true);
    });
    return () => subscription.remove();
  }, []);

  const moves = game?.history.length ?? 0;
  const lastMoves = useRef(moves);
  useEffect(() => {
    if (lastMoves.current === moves) return;
    lastMoves.current = moves;
    if (!settings.haptics) return;
    if (solved) buzzSuccess();
    else buzzTap();
  }, [moves, solved, settings.haptics]);

  const select = useCallback((cell: number) => dispatch({ type: 'select', cell }), [dispatch]);

  if (!game) return <Redirect href="/" />;

  const width = window.width - insets.left - insets.right - MARGIN * 2;
  const height = window.height - insets.top - insets.bottom;
  const sideBySide = width > height;
  const boardSize = sideBySide
    ? Math.min(height - 120, width / 2 - MARGIN, MAX_BOARD)
    : Math.min(width, Math.max(height - REST_OF_SCREEN, 280), MAX_BOARD);
  const cellsLeft = game.values.filter((value) => !value).length;
  const best = stats[game.difficulty].bestSeconds;

  return (
    <ScrollView
      alwaysBounceVertical={false}
      contentContainerStyle={[
        styles.content,
        sideBySide && styles.sideBySide,
        { paddingBottom: insets.bottom + MARGIN },
      ]}>
      <Stack.Screen options={{ title: DIFFICULTY_NAMES[game.difficulty] }} />

      <View style={{ width: boardSize }}>
        <View style={styles.status}>
          <Text
            accessibilityLabel={`Time ${formatTime(game.seconds)}`}
            style={[styles.time, { color: theme.ink }]}>
            {formatTime(game.seconds)}
          </Text>
          <Button
            kind="plain"
            label={paused ? 'Resume' : 'Pause'}
            disabled={solved}
            onPress={() => setPaused(!paused)}
          />
        </View>
        <Board game={game} settings={settings} maxSize={boardSize} paused={paused} onSelect={select} />
      </View>

      <View style={styles.controls}>
        <Controls game={game} width={boardSize} disabled={paused || solved} dispatch={dispatch} />
        {cellsLeft === 0 && !solved ? (
          <Text accessibilityLiveRegion="polite" style={[styles.notice, { color: theme.error }]}>
            The board is full, but something isn&apos;t right yet.
          </Text>
        ) : null}
      </View>

      <Dialog
        visible={solved && focused}
        title="Solved!"
        message={
          game.hints
            ? `${formatTime(game.seconds)} with ${game.hints} ${game.hints === 1 ? 'hint' : 'hints'}. Games with hints don't count for your best time.`
            : best === game.seconds
              ? `${formatTime(game.seconds)}, your best ${DIFFICULTY_NAMES[game.difficulty].toLowerCase()} time.`
              : `${formatTime(game.seconds)}. Your best is ${formatTime(best ?? game.seconds)}.`
        }
        onClose={() => router.back()}>
        <Button label="Done" onPress={() => router.back()} />
      </Dialog>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', gap: 18, paddingHorizontal: MARGIN },
  sideBySide: { flexDirection: 'row', justifyContent: 'center', gap: MARGIN * 2 },
  status: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -12 },
  time: { fontSize: 20, fontWeight: '700', fontVariant: ['tabular-nums'], paddingLeft: 4 },
  controls: { gap: 12 },
  notice: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
});
