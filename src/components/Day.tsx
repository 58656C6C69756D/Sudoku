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
  /** The height it has to fit in. */
  height?: number;
  /** Without this, the day is only a picture. */
  onPress?: () => void;
};

/** Room for the number and the space around it. */
const REST = 20;

/** One day of the calendar: its medal, or an empty circle, over its number. */
export function Day({ day, today, result, selected = false, height = 56, onPress }: Props) {
  const theme = useTheme();
  const date = fromDateKey(day);
  const mark = Math.max(16, Math.min(42, height - REST));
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
      style={[styles.day, { height }, selected && { backgroundColor: theme.pressed }]}>
      {result ? (
        <Medal medal={result.medal} difficulty={result.difficulty} size={mark} />
      ) : (
        <View
          style={[
            { width: mark - 4, height: mark - 4, borderRadius: mark / 2, margin: 2 },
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
  day: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 1, borderRadius: 12 },
  number: { fontSize: 13, lineHeight: 16, fontVariant: ['tabular-nums'] },
});
