import { StyleSheet, Text, View } from 'react-native';

import { DIFFICULTY_NAMES } from '../format';
import { DAILY_DIFFICULTIES, DailyResults, MEDALS } from '../game/daily';
import { useTheme } from '../theme';
import { Medal } from './Medal';
import { MEDAL_NAMES } from './medals';

/** Every medal there is, with how many of each the player has. Ones still to earn are faded. */
export function MedalCollection({ results }: { results: DailyResults }) {
  const theme = useTheme();
  const all = Object.values(results);

  return (
    <View>
      <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
        Your medals
      </Text>
      <View style={styles.row}>
        <View style={styles.name} />
        {DAILY_DIFFICULTIES.map((difficulty) => (
          <Text key={difficulty} maxFontSizeMultiplier={1.3} style={[styles.level, { color: theme.muted }]}>
            {DIFFICULTY_NAMES[difficulty]}
          </Text>
        ))}
      </View>
      {MEDALS.map((medal) => (
        <View key={medal} style={[styles.row, styles.line, { borderTopColor: theme.line }]}>
          <Text style={[styles.name, { color: theme.ink }]}>{MEDAL_NAMES[medal]}</Text>
          {DAILY_DIFFICULTIES.map((difficulty) => {
            const count = all.filter((r) => r.medal === medal && r.difficulty === difficulty).length;
            return (
              <View
                key={difficulty}
                accessible
                accessibilityLabel={`${DIFFICULTY_NAMES[difficulty]}, ${MEDAL_NAMES[medal]}: ${count}`}
                style={styles.medal}>
                <View style={{ opacity: count ? 1 : 0.25 }}>
                  <Medal medal={medal} difficulty={difficulty} size={44} />
                </View>
                <Text style={[styles.count, { color: count ? theme.ink : theme.muted }]}>{count}</Text>
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 20, fontWeight: '700', marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  line: { borderTopWidth: StyleSheet.hairlineWidth, paddingVertical: 10 },
  name: { flex: 1.1, fontSize: 15, lineHeight: 20, paddingRight: 8 },
  level: { flex: 1, textAlign: 'center', fontSize: 13, fontWeight: '500', paddingBottom: 8 },
  medal: { flex: 1, alignItems: 'center', gap: 2 },
  count: { fontSize: 14, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
