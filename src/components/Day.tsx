import { Pressable, StyleSheet, Text, View } from 'react-native';

import { addDays, DailyResult, DateKey, fromDateKey, medalOf } from '../game/daily';
import { DIFFICULTY_NAMES, formatDay } from '../format';
import { useTheme } from '../theme';
import { Medal } from './Medal';
import { MEDAL_NAMES } from './medals';

type Props = {
  day: DateKey;
  today: DateKey;
  result: DailyResult | undefined;
  /** The days of the current streak, which a band connects. */
  streak?: DateKey[];
  selected?: boolean;
  /** The height it has to fit in. */
  height?: number;
  /** Without this, the day is only a picture. */
  onPress?: () => void;
};

/** The number's height and the gap above it. */
const NUMBER = 17;
/** Room for the number and the space around it. */
const REST = 20;

const roundLeft = (size: number) => ({ borderTopLeftRadius: size / 2, borderBottomLeftRadius: size / 2 });
const roundRight = (size: number) => ({ borderTopRightRadius: size / 2, borderBottomRightRadius: size / 2 });

/** One day of the calendar: its medal, or an empty circle, over its number. */
export function Day({ day, today, result, streak = [], selected = false, height = 56, onPress }: Props) {
  const theme = useTheme();
  const date = fromDateKey(day);
  const mark = Math.max(16, Math.min(42, height - REST));
  const isToday = day === today;
  const future = day > today;
  const inStreak = streak.includes(day);
  const joinsLeft = streak.includes(addDays(day, -1));
  const joinsRight = streak.includes(addDays(day, 1));
  const medal = medalOf(result);
  let status = 'not played';
  if (result) status = `${DIFFICULTY_NAMES[result.difficulty]}, ${medal ? MEDAL_NAMES[medal] : 'not solved'}`;
  else if (future) status = 'not open yet';
  else if (isToday) status = 'today';

  return (
    <Pressable
      accessible
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityLabel={`${formatDay(date)}, ${status}`}
      accessibilityState={{ selected, disabled: future }}
      disabled={!onPress || future}
      onPress={onPress}
      style={[styles.day, { height }, selected && { backgroundColor: theme.pressed }]}>
      {inStreak ? (
        <View
          style={[
            styles.band,
            { height: mark, top: (height - mark - NUMBER) / 2, backgroundColor: theme.streak },
            joinsLeft ? { left: 0 } : { left: '50%', marginLeft: -mark / 2, ...roundLeft(mark) },
            joinsRight ? { right: 0 } : { right: '50%', marginRight: -mark / 2, ...roundRight(mark) },
          ]}
        />
      ) : null}
      {result && medal ? (
        // A browser draws an SVG under the band unless it's in a view.
        <View>
          <Medal medal={medal} difficulty={result.difficulty} size={mark} />
        </View>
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
  band: { position: 'absolute' },
  number: { fontSize: 13, lineHeight: 16, fontVariant: ['tabular-nums'] },
});
