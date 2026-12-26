import { Redirect, router, Stack, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Board } from '../components/Board';
import { Button } from '../components/Button';
import { Controls } from '../components/Controls';
import { Dialog } from '../components/Dialog';
import { IconButton } from '../components/IconButton';
import { Medal } from '../components/Medal';
import { countDays, describeSolve, DIFFICULTY_NAMES, formatTime } from '../format';
import { currentStreak, MAX_ERRORS } from '../game/daily';
import { vibrateEnd, vibrateTap } from '../haptics';
import { useAppState } from '../state/AppStateProvider';
import type { Mode, Move } from '../state/reducer';
import { useTheme } from '../theme';

const MARGIN = 12;
const MAX_BOARD = 620;
/** Room for the header, the line above the board and the controls below it. */
const REST_OF_SCREEN = 290;

export default function GameScreen() {
  const theme = useTheme();
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const mode: Mode = useLocalSearchParams<{ mode?: string }>().mode === 'daily' ? 'daily' : 'classic';
  const { state, dispatch } = useAppState();
  const { settings } = state;
  const game = state.games[mode];
  const [paused, setPaused] = useState(false);

  const ended = game !== null && game.status !== 'playing';
  const running = focused && !paused && !ended;

  const play = useCallback((move: Move) => dispatch({ type: 'play', mode, move }), [dispatch, mode]);
  const select = useCallback((cell: number) => play({ type: 'select', cell }), [play]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => play({ type: 'tick' }), 1000);
    return () => clearInterval(timer);
  }, [running, play]);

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
    if (ended) vibrateEnd(settings.vibration);
    else vibrateTap(settings.vibration);
  }, [moves, ended, settings.vibration]);

  if (!game) return <Redirect href="/" />;

  const width = window.width - insets.left - insets.right - MARGIN * 2;
  const height = window.height - insets.top - insets.bottom;
  const sideBySide = width > height;
  const boardSize = sideBySide
    ? Math.min(height - 120, width / 2 - MARGIN, MAX_BOARD)
    : Math.min(width, Math.max(height - REST_OF_SCREEN, 280), MAX_BOARD);
  const full = game.values.every(Boolean);
  const level = DIFFICULTY_NAMES[game.difficulty];

  return (
    <ScrollView
      alwaysBounceVertical={false}
      contentContainerStyle={[
        styles.content,
        sideBySide && styles.sideBySide,
        { paddingBottom: insets.bottom + MARGIN },
      ]}>
      <Stack.Screen options={{ title: mode === 'daily' ? `Daily, ${level.toLowerCase()}` : level }} />

      <View style={{ width: boardSize }}>
        <View style={styles.status}>
          <Text style={[styles.mistakes, { color: theme.muted }]}>
            {mode === 'daily' ? `Mistakes ${Math.min(game.tryErrors, MAX_ERRORS)} of ${MAX_ERRORS}` : ''}
            {game.tries > 1 ? `\n${game.errors} in total` : ''}
          </Text>
          <Text
            accessibilityLabel={`Time ${formatTime(game.seconds)}`}
            style={[styles.time, { color: theme.ink }]}>
            {formatTime(game.seconds)}
          </Text>
          <View style={styles.pause}>
            <IconButton
              icon={paused ? 'play' : 'pause'}
              label={paused ? 'Resume' : 'Pause'}
              disabled={ended}
              onPress={() => setPaused(!paused)}
            />
          </View>
        </View>
        <Board
          game={game}
          // The daily puzzle counts mistakes, so it always shows them.
          showMistakes={settings.showMistakes || mode === 'daily'}
          highlightMatches={settings.highlightMatches}
          maxSize={boardSize}
          paused={paused}
          onSelect={select}
        />
      </View>

      <View style={styles.controls}>
        <Controls game={game} width={boardSize} disabled={paused || ended} onMove={play} />
        {full && !ended ? (
          <Text accessibilityLiveRegion="polite" style={[styles.notice, { color: theme.error }]}>
            The board is full, but something isn&apos;t right yet.
          </Text>
        ) : null}
      </View>

      <EndDialog mode={mode} visible={ended && focused} />
    </ScrollView>
  );
}

function EndDialog({ mode, visible }: { mode: Mode; visible: boolean }) {
  const { state, dispatch, today } = useAppState();
  const game = state.games[mode];
  if (!game) return null;

  const time = formatTime(game.seconds);
  const result = game.date === null ? undefined : state.daily[game.date];
  let title = 'Solved';
  let message: string;
  const canRetry = game.status === 'failed' && game.date === today;
  if (result?.medal === 'failed') {
    title = 'Not solved';
    message = canRetry
      ? `That was your fourth mistake. You can try again until midnight, but your ${game.errors} mistakes still count.`
      : 'The day ended before you solved it. A new puzzle is ready.';
  } else if (result) {
    message = `${describeSolve(game.seconds, game.errors, game.tries)}. Your streak is ${countDays(currentStreak(state.daily, today))}.`;
  } else {
    const best = state.stats[game.difficulty].bestSeconds ?? game.seconds;
    message =
      best === game.seconds
        ? `${time}, your best ${DIFFICULTY_NAMES[game.difficulty].toLowerCase()} time.`
        : `${time}. Your best is ${formatTime(best)}.`;
  }

  return (
    <Dialog
      visible={visible}
      title={title}
      message={message}
      picture={
        result ? (
          <Animated.View entering={ZoomIn.springify().delay(150)}>
            <Medal medal={result.medal} difficulty={result.difficulty} size={128} ribbon />
          </Animated.View>
        ) : null
      }
      onClose={() => router.back()}>
      {canRetry ? <Button label="Try again" onPress={() => dispatch({ type: 'retryDaily', today })} /> : null}
      <Button kind={canRetry ? 'plain' : 'primary'} label="Done" onPress={() => router.back()} />
    </Dialog>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', gap: 24, paddingHorizontal: MARGIN },
  sideBySide: { flexDirection: 'row', justifyContent: 'center', gap: MARGIN * 2 },
  status: { flexDirection: 'row', alignItems: 'center' },
  mistakes: { flex: 1, fontSize: 14, lineHeight: 18, paddingLeft: 4 },
  time: { fontSize: 18, fontWeight: '600', fontVariant: ['tabular-nums'] },
  pause: { flex: 1, alignItems: 'flex-end', marginRight: -10 },
  controls: { gap: 12 },
  notice: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
});
