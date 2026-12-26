import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Calendar } from '../components/Calendar';
import { Medal } from '../components/Medal';
import { MedalCollection } from '../components/MedalCollection';
import { countDays, countMistakes, DIFFICULTY_NAMES, formatDay, formatTime } from '../format';
import {
  bestStreak,
  currentStreak,
  DAILY_DIFFICULTIES,
  DailyDifficulty,
  DateKey,
  fromDateKey,
  generateDailyPuzzle,
  MAX_ERRORS,
} from '../game/daily';
import { useAppState } from '../state/AppStateProvider';
import { isInProgress } from '../state/reducer';
import { useTheme } from '../theme';

export default function DailyScreen() {
  const insets = useSafeAreaInsets();
  const { state, today } = useAppState();
  const { daily } = state;
  /** Null follows today, also when the date changes while this is open. */
  const [picked, setPicked] = useState<DateKey | null>(null);
  const [month, setMonth] = useState(today);
  const selected = picked ?? today;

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

      <MedalCollection results={daily} />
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
  const playing = isInProgress(game) && game.date === day;
  const choosing = day === today && !result && !playing;
  const [level, setLevel] = useState<DailyDifficulty>('hard');

  const play = async () => {
    if (!playing) {
      setCreating(true);
      const puzzle = await generateDailyPuzzle(day, level);
      dispatch({ type: 'startDaily', date: day, difficulty: level, puzzle });
      setCreating(false);
    }
    router.push('/game?mode=daily');
  };

  let detail: string;
  if (result) {
    const outcome =
      result.medal !== 'failed'
        ? `Solved in ${formatTime(result.seconds)} with ${countMistakes(result.errors)}`
        : result.errors > MAX_ERRORS
          ? 'Ended by a fourth mistake'
          : 'Not finished that day';
    detail = `${DIFFICULTY_NAMES[result.difficulty]}. ${outcome}`;
  } else if (playing) {
    detail = `${DIFFICULTY_NAMES[game.difficulty]}. ${formatTime(game.seconds)} played, ${countMistakes(game.errors)}`;
  } else if (choosing) detail = 'Choose one level. You have until midnight, and a fourth mistake ends it.';
  else detail = 'Not played';

  return (
    <View style={[styles.panel, { backgroundColor: theme.surface }]}>
      <View style={styles.panelTop}>
        {result ? <Medal medal={result.medal} difficulty={result.difficulty} size={76} ribbon /> : null}
        <View style={styles.panelText}>
          <Text accessibilityRole="header" style={[styles.panelTitle, { color: theme.ink }]}>
            {day === today ? 'Today' : formatDay(fromDateKey(day))}
          </Text>
          <Text style={[styles.panelDetail, { color: theme.muted }]}>{detail}</Text>
        </View>
      </View>
      {choosing ? (
        <View accessibilityRole="radiogroup" style={styles.levels}>
          {DAILY_DIFFICULTIES.map((option) => {
            const chosen = option === level;
            return (
              <Pressable
                key={option}
                accessibilityRole="radio"
                accessibilityLabel={DIFFICULTY_NAMES[option]}
                accessibilityState={{ checked: chosen, disabled: creating }}
                disabled={creating}
                onPress={() => setLevel(option)}
                style={[
                  styles.level,
                  { backgroundColor: theme.background, borderColor: chosen ? theme.accent : 'transparent' },
                ]}>
                <Medal medal="gold" difficulty={option} size={48} />
                <Text maxFontSizeMultiplier={1.3} style={[styles.levelName, { color: chosen ? theme.accent : theme.ink }]}>
                  {DIFFICULTY_NAMES[option]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {choosing || playing ? (
        <Button
          label={creating ? 'Making the puzzle…' : playing ? 'Continue' : `Play ${DIFFICULTY_NAMES[level].toLowerCase()}`}
          disabled={creating}
          onPress={play}
        />
      ) : null}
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
  panel: { gap: 16, borderRadius: 24, padding: 20 },
  panelTop: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  panelText: { flex: 1 },
  panelTitle: { fontSize: 22, fontWeight: '700' },
  panelDetail: { fontSize: 15, lineHeight: 21, marginTop: 4 },
  levels: { flexDirection: 'row', gap: 10 },
  level: { flex: 1, alignItems: 'center', gap: 8, paddingVertical: 14, borderRadius: 16, borderWidth: 2 },
  levelName: { fontSize: 15, fontWeight: '600' },
  streaks: { flexDirection: 'row' },
  figure: { flex: 1 },
  figureValue: { fontSize: 24, fontWeight: '700' },
  figureLabel: { fontSize: 14, marginTop: 2 },
});
