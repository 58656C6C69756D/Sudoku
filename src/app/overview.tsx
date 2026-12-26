import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Flame } from '../components/Flame';
import { MedalCollection } from '../components/MedalCollection';
import { countDays } from '../format';
import { bestStreak, streakDays } from '../game/daily';
import { useAppState } from '../state/AppStateProvider';
import { resultsToShow } from '../state/reducer';
import { useTheme } from '../theme';

/** Streaks and medals from the daily puzzles. */
export default function OverviewScreen() {
  const insets = useSafeAreaInsets();
  const { state, today } = useAppState();
  const streak = streakDays(state.daily, today);
  return (
    <ScrollView
      alwaysBounceVertical={false}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.flame}>
        <Flame streak={streak.length} lit={streak[0] === today} size={112} />
      </View>
      <View style={styles.figures}>
        <Figure value={countDays(streak.length)} label="Current streak" />
        <Figure value={countDays(bestStreak(state.daily))} label="Best streak" />
      </View>
      <MedalCollection results={resultsToShow(state, today)} />
    </ScrollView>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  const theme = useTheme();
  return (
    <View accessible style={[styles.figure, { backgroundColor: theme.surface }]}>
      <Text style={[styles.value, { color: theme.ink }]}>{value}</Text>
      <Text style={[styles.label, { color: theme.muted }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, gap: 24, width: '100%', maxWidth: 560, alignSelf: 'center' },
  flame: { alignItems: 'center' },
  figures: { flexDirection: 'row', gap: 10 },
  figure: { flex: 1, borderRadius: 20, padding: 16 },
  value: { fontSize: 24, fontWeight: '700' },
  label: { fontSize: 14, marginTop: 2 },
});
