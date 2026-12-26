import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Calendar } from '../components/Calendar';
import { Medal } from '../components/Medal';
import { MEDAL_NAMES } from '../components/medals';
import { countDays, countMistakes, DIFFICULTY_NAMES, formatDay, formatTime } from '../format';
import {
  bestStreak,
  currentStreak,
  dailyDifficulty,
  DateKey,
  fromDateKey,
  generateDailyPuzzle,
  MAX_ERRORS,
  MEDALS,
} from '../game/daily';
import { useAppState } from '../state/AppStateProvider';
import { isInProgress } from '../state/reducer';
import { useTheme } from '../theme';

export default function DailyScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { state, today } = useAppState();
  const { daily } = state;
  /** Null follows today, also when the date changes while this is open. */
  const [picked, setPicked] = useState<DateKey | null>(null);
  const [month, setMonth] = useState(today);
  const selected = picked ?? today;
  const monthResults = Object.keys(daily).filter((day) => day.slice(0, 7) === month.slice(0, 7));

  return (
    <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
      <DayPanel day={selected} />

      <View style={styles.streaks}>
        <Figure value={countDays(currentStreak(daily, today))} label="Current streak" />
        <Figure value={countDays(bestStreak(daily))} label="Best streak" />
      </View>

      <Calendar
        month={month}
        today={today}
        selected={selected}
        results={daily}
        onSelect={(day) => setPicked(day === today ? null : day)}
        onChangeMonth={setMonth}
      />

      <View style={[styles.legend, { borderTopColor: theme.line }]}>
        {MEDALS.map((medal) => (
          <View key={medal} accessible style={styles.legendRow}>
            <Medal medal={medal} size={30} />
            <Text style={[styles.legendName, { color: theme.ink }]}>{MEDAL_NAMES[medal]}</Text>
            <Text style={[styles.legendCount, { color: theme.muted }]}>
              {monthResults.filter((day) => daily[day].medal === medal).length}
            </Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

/** What happened on a day, or the way into today's puzzle. */
function DayPanel({ day }: { day: DateKey }) {
  const theme = useTheme();
  const { state, dispatch, today } = useAppState();
  const [creating, setCreating] = useState(false);
  const result = state.daily[day];
  const game = state.games.daily;
  const difficulty = result?.difficulty ?? dailyDifficulty(day);
  const playing = isInProgress(game) && game.date === day;

  const play = async () => {
    if (!playing) {
      setCreating(true);
      const puzzle = await generateDailyPuzzle(day);
      dispatch({ type: 'startDaily', date: day, difficulty, puzzle });
      setCreating(false);
    }
    router.push('/game?mode=daily');
  };

  let detail: string;
  if (result?.medal === 'failed') {
    detail = result.errors > MAX_ERRORS ? 'Ended by a fourth mistake' : 'Not finished that day';
  } else if (result) detail = `Solved in ${formatTime(result.seconds)} with ${countMistakes(result.errors)}`;
  else if (playing) detail = `${formatTime(game.seconds)} played, ${countMistakes(game.errors)}`;
  else if (day === today) detail = 'One try. Solve it before midnight. A fourth mistake ends it.';
  else detail = 'Not played';

  return (
    <View style={[styles.panel, { backgroundColor: theme.surface }]}>
      {result ? <Medal medal={result.medal} size={76} ribbon /> : null}
      <View style={styles.panelText}>
        <Text accessibilityRole="header" style={[styles.panelTitle, { color: theme.ink }]}>
          {day === today ? 'Today' : formatDay(fromDateKey(day))}
        </Text>
        <Text style={[styles.panelDetail, { color: theme.muted }]}>
          {`${DIFFICULTY_NAMES[difficulty]}. ${detail}`}
        </Text>
        {day === today && !result ? (
          <View style={styles.play}>
            <Button
              label={creating ? 'Making the puzzle…' : playing ? 'Continue' : 'Play'}
              disabled={creating}
              onPress={play}
            />
          </View>
        ) : null}
      </View>
    </View>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  const theme = useTheme();
  return (
    <View accessible style={styles.figure}>
      <Text style={[styles.figureValue, { color: theme.ink }]}>{value}</Text>
      <Text style={[styles.figureLabel, { color: theme.muted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 24, width: '100%', maxWidth: 560, alignSelf: 'center' },
  panel: { flexDirection: 'row', alignItems: 'center', gap: 20, borderRadius: 24, padding: 20 },
  panelText: { flex: 1 },
  panelTitle: { fontSize: 22, fontWeight: '700' },
  panelDetail: { fontSize: 15, lineHeight: 21, marginTop: 4 },
  play: { marginTop: 16 },
  streaks: { flexDirection: 'row' },
  figure: { flex: 1 },
  figureValue: { fontSize: 24, fontWeight: '700' },
  figureLabel: { fontSize: 14, marginTop: 2 },
  legend: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 16, gap: 12 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  legendName: { flex: 1, fontSize: 16 },
  legendCount: { fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
