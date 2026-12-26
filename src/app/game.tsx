import { Redirect, router, Stack, useIsFocused, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { useReducedMotion, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Board, layOutBoard } from '../components/Board';
import { INTRO } from '../components/BoardIntro';
import { Button } from '../components/Button';
import { Controls } from '../components/Controls';
import { Dialog } from '../components/Dialog';
import { HeartDust } from '../components/HeartDust';
import { heartOffset, Hearts, useHeartLoss } from '../components/Hearts';
import { IconButton } from '../components/IconButton';
import { Medal } from '../components/Medal';
import { StreakCelebration } from '../components/StreakCelebration';
import { SOLVED_WAVE } from '../components/Wave';
import { countHints, describeSolve, DIFFICULTY_NAMES, formatTime, nameGame } from '../format';
import { currentStreak, DailyDifficulty, medalOf } from '../game/daily';
import { colOf, rowOf } from '../game/grid';
import { vibrateEnd, vibrateTap } from '../haptics';
import { useAppState } from '../state/AppStateProvider';
import type { Game, GameId, Move } from '../state/reducer';
import { useTheme } from '../theme';
import { useBannerHeight } from '../update/BannerHeight';

const MARGIN = 12;
const MAX_BOARD = 620;
/** The line above the board, and where the hearts start on it. */
const STATUS_HEIGHT = 44;
const HEARTS_LEFT = 2;
/** How long the last heart takes to turn to dust, in milliseconds. */
const LAST_HEART = 1500;
/** Room for the header, the line above the board and the controls below it. */
const REST_OF_SCREEN = 290;

export default function GameScreen() {
  const theme = useTheme();
  const focused = useIsFocused();
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const bannerHeight = useBannerHeight();
  const id = useLocalSearchParams<{ id?: string }>().id ?? '';
  const { state, dispatch, today } = useAppState();
  const { settings } = state;
  const game: Game | undefined = state.games[id];
  const isDaily = game?.date != null;
  const [paused, setPaused] = useState(false);

  const ended = game !== undefined && game.status !== 'playing';

  // A puzzle that hasn't been touched yet draws itself, also when it's tried again. The clock waits for it.
  const still = useReducedMotion();
  const [introTry, setIntroTry] = useState(game && !game.history.length && game.selected === null ? game.tries : null);
  const [seenTry, setSeenTry] = useState(game?.tries);
  if (game && game.tries !== seenTry) {
    setSeenTry(game.tries);
    setIntroTry(game.tries);
  }
  const appearing = introTry !== null && !still;
  useEffect(() => {
    if (!appearing) return;
    const timer = setTimeout(() => setIntroTry(null), INTRO);
    return () => clearTimeout(timer);
  }, [appearing, introTry]);

  const running = focused && !paused && !ended && !appearing;

  const play = useCallback((move: Move) => dispatch({ type: 'play', id, move, today }), [dispatch, id, today]);
  const select = useCallback((cell: number) => play({ type: 'select', cell }), [play]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => play({ type: 'tick' }), 1000);
    return () => clearInterval(timer);
  }, [running, play]);

  // Leaving the app pauses the game, so the clock never runs while the board is out of sight.
  // On an iPhone, the app switcher and calls only make the app inactive.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'background' || status === 'inactive') setPaused(true);
    });
    return () => subscription.remove();
  }, []);

  // The dialog waits until the wave has crossed the solved board, or the last heart is gone.
  const dialogDelay = still ? 0 : game?.status === 'solved' ? SOLVED_WAVE : LAST_HEART;
  const [dialogOpen, setDialogOpen] = useState(false);
  useEffect(() => {
    if (!ended) return;
    const timer = setTimeout(() => setDialogOpen(true), dialogDelay);
    return () => {
      clearTimeout(timer);
      setDialogOpen(false);
    };
  }, [ended, dialogDelay]);

  const loss = useHeartLoss(game);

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
  const height = window.height - insets.top - insets.bottom - bannerHeight;
  const sideBySide = width > height;
  const boardSize = sideBySide
    ? Math.min(height - 120, width / 2 - MARGIN, MAX_BOARD)
    : Math.min(width, Math.max(height - REST_OF_SCREEN, 280), MAX_BOARD);
  const board = layOutBoard(boardSize);
  const middle = (index: number) => board.offset(index) + board.cellSize / 2;
  const cellAt = (cell: number) => ({
    x: (boardSize - board.size) / 2 + middle(colOf(cell)),
    y: STATUS_HEIGHT + middle(rowOf(cell)),
  });
  const heartAt = (place: number) => ({ x: HEARTS_LEFT + heartOffset(game, place), y: STATUS_HEIGHT / 2 });
  const full = game.values.every(Boolean);
  const level = nameGame(game);

  return (
    <ScrollView
      alwaysBounceVertical={false}
      contentContainerStyle={[
        styles.content,
        sideBySide && styles.sideBySide,
        { paddingBottom: insets.bottom + MARGIN },
      ]}>
      <Stack.Screen options={{ title: isDaily ? `Daily, ${level.toLowerCase()}` : level }} />

      <View style={{ width: boardSize, zIndex: 1 }}>
        <View style={styles.status}>
          <View style={styles.hearts}><Hearts game={game} /></View>
          <Text
            accessibilityLabel={`Time ${formatTime(game.seconds)}`}
            style={[styles.time, { color: theme.ink }]}>
            {formatTime(game.seconds)}
          </Text>
          <View style={styles.pause}>
            <IconButton
              icon={paused ? 'play' : 'pause'}
              label={paused ? 'Resume' : 'Pause'}
              disabled={ended || appearing}
              onPress={() => setPaused(!paused)}
            />
          </View>
        </View>
        <Board
          game={game}
          maxSize={boardSize}
          paused={paused}
          appearing={appearing}
          onSelect={select}
        />
        {loss ? (
          <HeartDust key={loss.id} loss={loss} heartAt={heartAt} cellAt={cellAt(loss.cell)} cellSize={board.cellSize} />
        ) : null}
      </View>

      <View style={styles.controls}>
        <Controls game={game} width={boardSize} hints={settings.hints} disabled={paused || ended || appearing} onMove={play} />
        {full && !ended ? (
          <Text accessibilityLiveRegion="polite" style={[styles.notice, { color: theme.error }]}>
            The board is full, but something isn&apos;t right yet.
          </Text>
        ) : null}
      </View>

      <EndDialog id={id} visible={ended && dialogOpen && focused} />
    </ScrollView>
  );
}

function EndDialog({ id, visible }: { id: GameId; visible: boolean }) {
  const { state, dispatch, today } = useAppState();
  const game: Game | undefined = state.games[id];
  if (!game) return null;

  const time = formatTime(game.seconds);
  const result = game.date === null ? undefined : state.daily[game.date];
  const medal = medalOf(result);
  let title = 'Solved';
  let message: string;
  const failed = game.status === 'failed';
  if (failed) {
    title = 'Not solved';
    message = 'You lost your last heart. You can try the same puzzle again with new hearts.';
    if (result) message = 'You lost your last heart. You can try again for an iron medal.';
  } else if (result) {
    message = `${describeSolve(game)}.${result.onTime ? '' : ' It was from an earlier day, so your streak stays as it is.'}`;
  } else if (game.difficulty === 'custom') {
    message = `${describeSolve(game)}.`;
  } else if (game.hints) {
    message = `${time} with ${countHints(game.hints)}. Only games without hints set a best time.`;
  } else {
    const best = state.stats[game.difficulty].bestSeconds ?? game.seconds;
    message =
      best === game.seconds
        ? `${time}, your best ${DIFFICULTY_NAMES[game.difficulty].toLowerCase()} time.`
        : `${time}. Your best is ${formatTime(best)}.`;
  }

  const retry = () => {
    const { date, difficulty } = game;
    if (date === null) dispatch({ type: 'retryClassic', id });
    // Only startDaily sets a date, and it takes only the daily levels.
    else dispatch({ type: 'startDaily', date, difficulty: difficulty as DailyDifficulty, puzzle: game });
  };

  return (
    <Dialog
      visible={visible}
      title={title}
      message={message}
      picture={
        result && medal ? (
          <Animated.View entering={ZoomIn.springify().delay(150)}>
            <Medal medal={medal} difficulty={result.difficulty} size={128} ribbon />
          </Animated.View>
        ) : null
      }
      onClose={() => router.back()}>
      {result?.onTime ? <StreakCelebration streak={currentStreak(state.daily, today)} /> : null}
      {failed ? <Button label="Try again" onPress={retry} /> : null}
      <Button kind={failed ? 'plain' : 'primary'} label="Done" onPress={() => router.back()} />
    </Dialog>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, alignItems: 'center', gap: 24, paddingHorizontal: MARGIN },
  sideBySide: { flexDirection: 'row', justifyContent: 'center', gap: MARGIN * 2 },
  status: { height: STATUS_HEIGHT, flexDirection: 'row', alignItems: 'center' },
  hearts: { flex: 1, paddingLeft: HEARTS_LEFT },
  time: { fontSize: 18, fontWeight: '600', fontVariant: ['tabular-nums'] },
  pause: { flex: 1, alignItems: 'flex-end', marginRight: -10 },
  controls: { gap: 12 },
  notice: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
});
