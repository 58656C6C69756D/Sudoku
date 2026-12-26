import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Day } from '../components/Day';
import { Dialog } from '../components/Dialog';
import { IconButton } from '../components/IconButton';
import { countDays, countMistakes, DIFFICULTY_NAMES, formatTime } from '../format';
import { addDays, currentStreak } from '../game/daily';
import { DIFFICULTIES, Difficulty, generatePuzzle } from '../game/generator';
import { useAppState } from '../state/AppStateProvider';
import { DifficultyStats, isInProgress } from '../state/reducer';
import { useTheme } from '../theme';

function describeStats({ solved, bestSeconds }: DifficultyStats): string {
  if (bestSeconds === null) return solved ? `${solved} solved` : 'Not solved yet';
  return `${solved} solved, best ${formatTime(bestSeconds)}`;
}

export default function HomeScreen() {
  const theme = useTheme();
  const { state, dispatch } = useAppState();
  const classic = state.games.classic;
  const [creating, setCreating] = useState<Difficulty | null>(null);
  const [replacing, setReplacing] = useState<Difficulty | null>(null);

  const start = async (difficulty: Difficulty) => {
    setReplacing(null);
    setCreating(difficulty);
    const puzzle = await generatePuzzle(difficulty);
    dispatch({ type: 'startClassic', difficulty, puzzle });
    setCreating(null);
    router.push('/game?mode=classic');
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
            Sudoku
          </Text>
          <IconButton icon="sliders" label="Settings" onPress={() => router.push('/settings')} />
        </View>

        <DailyCard />

        <Text accessibilityRole="header" style={[styles.section, { color: theme.ink }]}>
          Play
        </Text>
        <View style={[styles.group, { backgroundColor: theme.surface }]}>
          {isInProgress(classic) ? (
            <Row
              title="Continue"
              detail={`${DIFFICULTY_NAMES[classic.difficulty]}, ${formatTime(classic.seconds)} played, ${
                classic.values.filter((value) => !value).length
              } cells left`}
              disabled={creating !== null}
              onPress={() => router.push('/game?mode=classic')}
            />
          ) : null}
          {DIFFICULTIES.map((difficulty, i) => (
            <Row
              key={difficulty}
              title={DIFFICULTY_NAMES[difficulty]}
              detail={creating === difficulty ? 'Making a puzzle…' : describeStats(state.stats[difficulty])}
              line={i > 0 || isInProgress(classic)}
              busy={creating === difficulty}
              disabled={creating !== null}
              onPress={() => (isInProgress(classic) ? setReplacing(difficulty) : start(difficulty))}
            />
          ))}
        </View>
      </ScrollView>

      <Dialog
        visible={replacing !== null}
        title="Start a new game?"
        message="The game you're playing will be lost."
        onClose={() => setReplacing(null)}>
        <Button label="Start new game" onPress={() => replacing && start(replacing)} />
        <Button kind="plain" label="Keep playing" onPress={() => setReplacing(null)} />
      </Dialog>
    </SafeAreaView>
  );
}

function DailyCard() {
  const theme = useTheme();
  const { state, today } = useAppState();
  const { daily } = state;
  const game = state.games.daily;
  const result = daily[today];
  const streak = currentStreak(daily, today);
  const lastWeek = [-6, -5, -4, -3, -2, -1, 0].map((days) => addDays(today, days));

  const detail = result
    ? result.medal === 'failed'
      ? 'Not solved today. A new one comes tomorrow.'
      : `${DIFFICULTY_NAMES[result.difficulty]} solved in ${formatTime(result.seconds)} with ${countMistakes(result.errors)}`
    : isInProgress(game)
      ? `${DIFFICULTY_NAMES[game.difficulty]} in progress, ${formatTime(game.seconds)} played`
      : 'Choose a level and earn a medal';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Daily puzzle. ${detail}. Streak ${countDays(streak)}.`}
      onPress={() => router.push('/daily')}
      style={({ pressed }) => [styles.daily, { backgroundColor: pressed ? theme.pressed : theme.surface }]}>
      <View style={styles.dailyTop}>
        <View style={styles.rowText}>
          <Text style={[styles.dailyTitle, { color: theme.ink }]}>Daily puzzle</Text>
          <Text style={[styles.detail, { color: theme.muted }]}>{detail}</Text>
        </View>
        <Feather name="chevron-right" size={20} color={theme.muted} />
      </View>
      <View pointerEvents="none" style={styles.week}>
        {lastWeek.map((day) => (
          <Day key={day} day={day} today={today} result={daily[day]} />
        ))}
      </View>
      {streak > 0 ? (
        <Text style={[styles.streak, { color: theme.ink }]}>{`${countDays(streak)} in a row`}</Text>
      ) : null}
    </Pressable>
  );
}

type RowProps = {
  title: string;
  detail: string;
  line?: boolean;
  busy?: boolean;
  disabled: boolean;
  onPress: () => void;
};

function Row({ title, detail, line = false, busy = false, disabled, onPress }: RowProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        line && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line },
        { backgroundColor: pressed ? theme.pressed : 'transparent', opacity: disabled && !busy ? 0.4 : 1 },
      ]}>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: theme.ink }]}>{title}</Text>
        <Text style={[styles.detail, { color: theme.muted }]}>{detail}</Text>
      </View>
      {busy ? (
        <ActivityIndicator color={theme.ink} />
      ) : (
        <Feather name="chevron-right" size={20} color={theme.muted} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -10 },
  title: { fontSize: 34, fontWeight: '700', letterSpacing: -0.8 },
  section: { fontSize: 20, fontWeight: '700', marginTop: 28, marginBottom: 12 },
  daily: { borderRadius: 24, padding: 20, marginTop: 20, gap: 14 },
  dailyTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dailyTitle: { fontSize: 20, fontWeight: '700' },
  week: { flexDirection: 'row', marginHorizontal: -6 },
  streak: { fontSize: 15, fontWeight: '600' },
  group: { borderRadius: 24, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingVertical: 14 },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 17, fontWeight: '600' },
  detail: { fontSize: 14, lineHeight: 20, marginTop: 1 },
});
