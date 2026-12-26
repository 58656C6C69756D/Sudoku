import { getCalendars } from 'expo-localization';
import { ReactNode, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { addDays, DailyResults, DateKey, fromDateKey, toDateKey } from '../game/daily';
import { formatMonth } from '../format';
import { useTheme } from '../theme';
import { Day } from './Day';
import { IconButton } from './IconButton';

type Props = {
  /** Any day of the month to show. */
  month: DateKey;
  today: DateKey;
  selected: DateKey;
  results: DailyResults;
  /** The days of the current streak. */
  streak: DateKey[];
  /** Between the month's name and the arrows. */
  children?: ReactNode;
  onSelect: (day: DateKey) => void;
  onChangeMonth: (month: DateKey) => void;
};

const HEADER = 44;
const WEEKDAYS_ROW = 24;
const MIN_WEEK = 34;
const MAX_WEEK = 84;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const firstOfMonth = (day: DateKey) => `${day.slice(0, 7)}-01`;

/** The weeks of a month. Places before the first day and after the last are null. */
function weeksOf(month: DateKey, firstWeekday: number): (DateKey | null)[][] {
  const first = firstOfMonth(month);
  const blanks = (fromDateKey(first).getDay() - firstWeekday + 7) % 7;
  const cells: (DateKey | null)[] = new Array(blanks).fill(null);
  for (let day = first; day.slice(0, 7) === first.slice(0, 7); day = addDays(day, 1)) cells.push(day);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}

export function Calendar({ month, today, selected, results, streak, children, onSelect, onChangeMonth }: Props) {
  const theme = useTheme();
  const [height, setHeight] = useState(0);
  // The phone counts weekdays from 1, which is Sunday.
  const firstWeekday = (getCalendars()[0]?.firstWeekday ?? 1) - 1;

  const weeks = weeksOf(month, firstWeekday);
  /** The weeks share the space there is, so that the month fits on the screen. */
  const weekHeight = Math.max(MIN_WEEK, Math.min(MAX_WEEK, (height - HEADER - WEEKDAYS_ROW) / weeks.length));

  const move = (by: number) => {
    const date = fromDateKey(firstOfMonth(month));
    date.setMonth(date.getMonth() + by);
    onChangeMonth(toDateKey(date));
  };

  return (
    <View
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      style={{ flex: 1, minHeight: HEADER + WEEKDAYS_ROW + MIN_WEEK * weeks.length }}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
          {formatMonth(fromDateKey(month))}
        </Text>
        {children}
        <View style={styles.arrows}>
          <IconButton icon="chevron-left" label="Previous month" onPress={() => move(-1)} />
          <IconButton
            icon="chevron-right"
            label="Next month"
            disabled={firstOfMonth(month) >= firstOfMonth(today)}
            onPress={() => move(1)}
          />
        </View>
      </View>
      <View style={styles.week}>
        {WEEKDAYS.map((_, i) => (
          <Text key={i} maxFontSizeMultiplier={1.2} style={[styles.weekday, { color: theme.muted }]}>
            {WEEKDAYS[(i + firstWeekday) % 7]}
          </Text>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={w} style={styles.week}>
          {week.map((day, i) =>
            day ? (
              <Day
                key={day}
                day={day}
                today={today}
                result={results[day]}
                streak={streak}
                height={weekHeight}
                selected={day === selected}
                onPress={() => onSelect(day)}
              />
            ) : (
              <View key={i} style={styles.blank} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { height: HEADER, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -10 },
  title: { flex: 1, fontSize: 20, fontWeight: '700' },
  arrows: { flexDirection: 'row', marginLeft: 8 },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '500', lineHeight: WEEKDAYS_ROW },
  blank: { flex: 1 },
});
