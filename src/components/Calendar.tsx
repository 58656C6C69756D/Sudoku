import { getCalendars } from 'expo-localization';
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
  onSelect: (day: DateKey) => void;
  onChangeMonth: (month: DateKey) => void;
};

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

export function Calendar({ month, today, selected, results, onSelect, onChangeMonth }: Props) {
  const theme = useTheme();
  // The phone counts weekdays from 1, which is Sunday.
  const firstWeekday = (getCalendars()[0]?.firstWeekday ?? 1) - 1;

  const move = (by: number) => {
    const date = fromDateKey(firstOfMonth(month));
    date.setMonth(date.getMonth() + by);
    onChangeMonth(toDateKey(date));
  };

  return (
    <View>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
          {formatMonth(fromDateKey(month))}
        </Text>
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
      {weeksOf(month, firstWeekday).map((week, w) => (
        <View key={w} style={styles.week}>
          {week.map((day, i) =>
            day ? (
              <Day
                key={day}
                day={day}
                today={today}
                result={results[day]}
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
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -10 },
  title: { fontSize: 20, fontWeight: '700' },
  arrows: { flexDirection: 'row' },
  week: { flexDirection: 'row', marginTop: 4 },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12, fontWeight: '500', marginTop: 4 },
  blank: { flex: 1 },
});
