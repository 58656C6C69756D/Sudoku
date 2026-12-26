import { router, Stack, useIsFocused } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Calendar } from '../components/Calendar';
import { Flame } from '../components/Flame';
import { useLevelLooks } from '../components/levels';
import { Medal } from '../components/Medal';
import { countMistakes, describeSolve, DIFFICULTY_NAMES, formatDay, formatTime } from '../format';
import {
  DAILY_DIFFICULTIES,
  DailyDifficulty,
  DateKey,
  fromDateKey,
  generateDailyPuzzle,
  streakDays,
} from '../game/daily';
import { useAppState } from '../state/AppStateProvider';
import { isInProgress, resultsToShow } from '../state/reducer';
import { useTheme } from '../theme';

const openOverview = () => router.push('/overview');

export default function DailyScreen() {
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const { state, today } = useAppState();
  const streak = streakDays(state.daily, today);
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
        results={resultsToShow(state, today)}
        streak={streak}
        onSelect={(day) => setPicked(day === today ? null : day)}
        onChangeMonth={setMonth}>
        <Flame streak={streak.length} lit={streak[0] === today} size={36} moving={focused} />
      </Calendar>
      <DayPanel day={selected} />
    </ScrollView>
  );
}

/** What happened on a day, and the way into its puzzle. Past days can still be solved, for a medal. */
function DayPanel({ day }: { day: DateKey }) {
  const theme = useTheme();
  const { state, dispatch, today } = useAppState();
  const [creating, setCreating] = useState(false);
  const [level, setLevel] = useState<DailyDifficulty>('hard');
  const isToday = day === today;
  const result = resultsToShow(state, today)[day];
  const game = state.games[day];
  const playing = isInProgress(game);
  const solved = result !== undefined && result.medal !== 'failed';
  const failed = !playing && result?.medal === 'failed';
  const choosing = !result && !playing;

  const play = async () => {
    if (!playing) {
      setCreating(true);
      const difficulty = result?.difficulty ?? level;
      const puzzle = await generateDailyPuzzle(day, difficulty);
      dispatch({ type: 'startDaily', date: day, difficulty, puzzle });
      setCreating(false);
    }
    router.push(`/game?id=${day}`);
  };

  let detail: string;
  if (playing) {
    detail = `${DIFFICULTY_NAMES[game.difficulty]}. ${formatTime(game.seconds)} played, ${countMistakes(game.errors)}`;
  } else if (failed) {
    detail = `${DIFFICULTY_NAMES[result.difficulty]}, ${countMistakes(result.errors)}. They still count if you try again.`;
  } else if (solved) {
    detail = `${DIFFICULTY_NAMES[result.difficulty]}. ${describeSolve(result.seconds, result.errors, result.tries)}`;
    if (!result.onTime) detail += '. Solved late, so not part of a streak.';
  } else if (isToday) detail = 'Solve it before midnight for your streak.';
  else detail = 'It counts for a medal, but not for your streak.';

  let action: string | null = null;
  if (creating) action = 'Making the puzzle…';
  else if (playing) action = 'Continue';
  else if (failed) action = 'Try again';
  else if (choosing) action = `Play ${DIFFICULTY_NAMES[level].toLowerCase()}`;

  return (
    <View style={[styles.panel, { backgroundColor: theme.surface }]}>
      <View style={[styles.top, !choosing && styles.fill]}>
        {result ? <Medal medal={result.medal} difficulty={result.difficulty} size={88} ribbon /> : null}
        <View style={styles.text}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
            {isToday ? 'Today' : formatDay(fromDateKey(day))}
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
