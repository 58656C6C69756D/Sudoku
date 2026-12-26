import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DailyResult, DateKey, fromDateKey } from '../game/daily';
import { DIFFICULTY_NAMES, formatDay } from '../format';
import { useTheme } from '../theme';
import { Medal } from './Medal';
import { MEDAL_NAMES } from './medals';

type Props = {
  day: DateKey;
  today: DateKey;
  result: DailyResult | undefined;
  selected?: boolean;
  /** Without this, the day is only a picture. */
  onPress?: () => void;
};

const MARK = 34;

/** One day of the calendar: its medal, or an empty circle, over its number. */
export function Day({ day, today, result, selected = false, onPress }: Props) {
  const theme = useTheme();
  const date = fromDateKey(day);
  const isToday = day === today;
  const future = day > today;
  const status = result ? `${DIFFICULTY_NAMES[result.difficulty]}, ${MEDAL_NAMES[result.medal]}` : future ? 'not open yet' : isToday ? 'today' : 'not played';

  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${formatDay(date)}, ${status}`}
      accessibilityState={{ selected, disabled: future }}
      disabled={!onPress || future}
      onPress={onPress}
      style={[styles.day, selected && { backgroundColor: theme.pressed }]}>
      {result ? (
        <Medal medal={result.medal} difficulty={result.difficulty} size={MARK} />
      ) : (
        <View
          style={[
            styles.empty,
            isToday
              ? { borderWidth: 2, borderColor: theme.accent }
              : { backgroundColor: future ? 'transparent' : theme.line },
            future && { borderWidth: 1, borderColor: theme.line },
          ]}
        />
      )}
      <Text
        maxFontSizeMultiplier={1.2}
        style={[
          styles.number,
          { color: isToday ? theme.accent : theme.muted, fontWeight: isToday ? '700' : '500' },
          future && { opacity: 0.55 },
        ]}>
        {date.getDate()}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  day: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 5, borderRadius: 12 },
  empty: { width: MARK - 4, height: MARK - 4, borderRadius: MARK / 2, margin: 2 },
  number: { fontSize: 13, fontVariant: ['tabular-nums'] },
});
