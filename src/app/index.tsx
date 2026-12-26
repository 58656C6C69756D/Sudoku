import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Day } from '../components/Day';
import { IconButton } from '../components/IconButton';
import { LevelPicture } from '../components/LevelPicture';
import { useLevelLooks } from '../components/levels';
import { countDays, describeSolve, DIFFICULTY_NAMES, formatTime } from '../format';
import { addDays, currentStreak } from '../game/daily';
import { useAppState } from '../state/AppStateProvider';
import { isInProgress } from '../state/reducer';
import { useTheme } from '../theme';

export default function HomeScreen() {
  const theme = useTheme();
  const { state } = useAppState();

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
            Sudoku
          </Text>
          <IconButton icon="sliders" label="Settings" onPress={() => router.push('/settings')} />
        </View>

        <DailyCard />

        <PlayCard />
        {isInProgress(state.games.classic) ? (
          <Button kind="plain" label="New game" onPress={() => router.push('/levels')} />
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

/** Continues the normal game in its level's colors, or leads to the choice of level. */
function PlayCard() {
  const looks = useLevelLooks();
  const { state } = useAppState();
  const saved = state.games.classic;
  const game = isInProgress(saved) ? saved : null;
  const difficulty = game?.difficulty ?? 'hard';
  const look = looks[difficulty];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(game ? '/game?mode=classic' : '/levels')}
      style={({ pressed }) => [styles.card, { backgroundColor: look.background, opacity: pressed ? 0.85 : 1 }]}>
      <View style={styles.cardText}>
        <Text style={[styles.playTitle, { color: look.text }]}>{game ? 'Continue' : 'Play'}</Text>
        <Text style={[styles.detail, { color: look.detail }]}>
          {game
            ? `${DIFFICULTY_NAMES[difficulty]}, ${formatTime(game.seconds)} played, ${
                game.values.filter((value) => !value).length
              } cells left`
            : 'Choose from five levels'}
        </Text>
      </View>
      <View style={styles.picture}>
        <LevelPicture difficulty={difficulty} values={game?.values} />
      </View>
    </Pressable>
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
      ? 'Not solved yet. You can try again today.'
      : `${DIFFICULTY_NAMES[result.difficulty]}. ${describeSolve(result.seconds, result.errors, result.tries)}`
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
        <View style={styles.dailyText}>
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

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, padding: 20, width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -10 },
  title: { fontSize: 34, fontWeight: '700', letterSpacing: -0.8 },
  daily: { borderRadius: 24, padding: 20, marginTop: 20, marginBottom: 12, gap: 14 },
  dailyTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dailyText: { flex: 1 },
  dailyTitle: { fontSize: 20, fontWeight: '700' },
  detail: { fontSize: 14, lineHeight: 20, marginTop: 1 },
  week: { flexDirection: 'row', marginHorizontal: -6 },
  streak: { fontSize: 15, fontWeight: '600' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: 24, padding: 20 },
  cardText: { flex: 1 },
  playTitle: { fontSize: 26, fontWeight: '700' },
  picture: { width: 120, height: 120 },
});
