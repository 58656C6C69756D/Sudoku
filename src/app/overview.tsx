import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { MedalCollection } from '../components/MedalCollection';
import { countDays } from '../format';
import { bestStreak, currentStreak } from '../game/daily';
import { useAppState } from '../state/AppStateProvider';
import { useTheme } from '../theme';

/** Streaks and medals from the daily puzzles. */
export default function OverviewScreen() {
  const insets = useSafeAreaInsets();
  const { state, today } = useAppState();
  return (
    <ScrollView
      alwaysBounceVertical={false}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.figures}>
        <Figure value={countDays(currentStreak(state.daily, today))} label="Current streak" />
        <Figure value={countDays(bestStreak(state.daily))} label="Best streak" />
      </View>
      <MedalCollection results={state.daily} />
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
  figures: { flexDirection: 'row', gap: 10 },
  figure: { flex: 1, borderRadius: 20, padding: 16 },
  value: { fontSize: 24, fontWeight: '700' },
  label: { fontSize: 14, marginTop: 2 },
});
