import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Calendar } from '../components/Calendar';
import { useLevelLooks } from '../components/levels';
import { Medal } from '../components/Medal';
import { countMistakes, describeSolve, DIFFICULTY_NAMES, formatDay, formatTime } from '../format';
import {
  DAILY_DIFFICULTIES,
  DailyDifficulty,
  DateKey,
  fromDateKey,
  generateDailyPuzzle,
} from '../game/daily';
import { useAppState } from '../state/AppStateProvider';
import { isInProgress } from '../state/reducer';
import { useTheme } from '../theme';

const openOverview = () => router.push('/overview');

export default function DailyScreen() {
  const insets = useSafeAreaInsets();
  const { state, today } = useAppState();
  /** Null follows today, also when the date changes while this is open. */
  const [picked, setPicked] = useState<DateKey | null>(null);
  const [month, setMonth] = useState(today);
  const selected = picked ?? today;

  return (
    <ScrollView
      alwaysBounceVertical={false}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}>
      <Stack.Screen
        options={{ headerRight: () => <Button kind="plain" label="Overview" onPress={openOverview} /> }}
      />
      <Calendar
        month={month}
        today={today}
        selected={selected}
        results={state.daily}
        onSelect={(day) => setPicked(day === today ? null : day)}
        onChangeMonth={setMonth}
      />
      <DayPanel day={selected} />
    </ScrollView>
  );
}

/** What happened on a day, or the way into today's puzzle. */
function DayPanel({ day }: { day: DateKey }) {
  const theme = useTheme();
  const { state, dispatch, today } = useAppState();
  const [creating, setCreating] = useState(false);
  const [level, setLevel] = useState<DailyDifficulty>('hard');
  const result = state.daily[day];
  const game = state.games.daily;
  const playing = isInProgress(game) && game.date === day;
  const failed = result?.medal === 'failed';
  const canRetry = failed && day === today;
  const choosing = day === today && !result && !playing;

  const play = async () => {
    if (canRetry) dispatch({ type: 'retryDaily', today });
    if (choosing) {
      setCreating(true);
      const puzzle = await generateDailyPuzzle(day, level);
      dispatch({ type: 'startDaily', date: day, difficulty: level, puzzle });
      setCreating(false);
    }
    router.push('/game?mode=daily');
  };

  let detail: string;
  if (failed) {
    const mistakes = countMistakes(result.errors);
    detail = canRetry
      ? `${DIFFICULTY_NAMES[result.difficulty]}, ${mistakes}. They still count if you try again.`
      : `${DIFFICULTY_NAMES[result.difficulty]}. Not solved, ${mistakes}`;
  } else if (result) {
    detail = `${DIFFICULTY_NAMES[result.difficulty]}. ${describeSolve(result.seconds, result.errors, result.tries)}`;
  } else if (playing) {
    detail = `${DIFFICULTY_NAMES[game.difficulty]}. ${formatTime(game.seconds)} played, ${countMistakes(game.errors)}`;
  } else if (choosing) detail = 'Solve it before midnight.';
  else detail = 'Not played';

  let action: string | null = null;
  if (creating) action = 'Making the puzzle…';
  else if (canRetry) action = 'Try again';
  else if (playing) action = 'Continue';
  else if (choosing) action = `Play ${DIFFICULTY_NAMES[level].toLowerCase()}`;

  return (
    <View style={[styles.panel, { backgroundColor: theme.surface }]}>
      <View style={[styles.top, !choosing && styles.fill]}>
        {result ? <Medal medal={result.medal} difficulty={result.difficulty} size={88} ribbon /> : null}
        <View style={styles.text}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
            {day === today ? 'Today' : formatDay(fromDateKey(day))}
          </Text>
          <Text style={[styles.detail, { color: theme.muted }]}>{detail}</Text>
        </View>
      </View>
      {choosing ? <LevelChoice level={level} disabled={creating} onChange={setLevel} /> : null}
      {action ? <Button label={action} disabled={creating} onPress={play} /> : null}
    </View>
  );
}

type LevelChoiceProps = {
  level: DailyDifficulty;
  disabled: boolean;
  onChange: (level: DailyDifficulty) => void;
};

function LevelChoice({ level, disabled, onChange }: LevelChoiceProps) {
  const theme = useTheme();
  const looks = useLevelLooks();
  return (
    <View accessibilityRole="radiogroup" style={styles.levels}>
      {DAILY_DIFFICULTIES.map((option) => {
        const chosen = option === level;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityLabel={DIFFICULTY_NAMES[option]}
            accessibilityState={{ checked: chosen, disabled }}
            disabled={disabled}
            onPress={() => onChange(option)}
            style={[styles.ring, { borderColor: chosen ? theme.ink : 'transparent' }]}>
            <View style={[styles.level, { backgroundColor: looks[option].background }]}>
              <Medal medal="gold" difficulty={option} size={40} />
              <Text maxFontSizeMultiplier={1.3} style={[styles.levelName, { color: looks[option].text }]}>
                {DIFFICULTY_NAMES[option]}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: 20,
    gap: 12,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  /** As tall as it is with the level choice, so the calendar stays put when another day is selected. */
  panel: { minHeight: 232, justifyContent: 'space-between', gap: 12, borderRadius: 24, padding: 16 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  fill: { flex: 1 },
  text: { flex: 1 },
  title: { fontSize: 20, fontWeight: '700' },
  detail: { fontSize: 14, lineHeight: 20, marginTop: 2 },
  levels: { flexDirection: 'row', gap: 4 },
  ring: { flex: 1, borderWidth: 2.5, borderRadius: 20, padding: 3 },
  level: { alignItems: 'center', gap: 6, paddingVertical: 10, borderRadius: 14 },
  levelName: { fontSize: 15, fontWeight: '600' },
});
