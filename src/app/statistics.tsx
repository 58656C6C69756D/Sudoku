import { useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HeartNumber } from '../components/HeartNumber';
import { RatingRangePicker } from '../components/RatingRangePicker';
import { mix } from '../color';
import { countHints, formatRating, formatRecentDay, formatTime } from '../format';
import type { DateKey } from '../game/daily';
import { useAppState } from '../state/AppStateProvider';
import { isInRange, RatingRange, ratingScale, Solve, summarize } from '../state/history';
import { useTheme } from '../theme';

/** Times and hearts of the solved puzzles in a range of ratings. */
export default function StatisticsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { state, today } = useAppState();
  const { history } = state;
  const scale = ratingScale(history);
  /** Null is everything. */
  const [chosen, setChosen] = useState<RatingRange | null>(null);
  const range = chosen ?? scale;
  const solves = history.filter(({ rating }) => isInRange(rating, range)).reverse();
  const summary = summarize(solves);

  if (!history.length) {
    return (
      <View style={styles.empty}>
        <Text style={[styles.title, styles.centered, { color: theme.ink }]}>No solved puzzles yet</Text>
        <Text style={[styles.emptyText, { color: theme.muted }]}>
          Every puzzle you solve from now on is listed here with its rating, date, time and hearts.
        </Text>
      </View>
    );
  }

  return (
    <FlatList
      data={solves}
      // Solved puzzles have no id, but their place counted from the oldest one never changes.
      keyExtractor={(_, index) => String(solves.length - index)}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}
      ListHeaderComponent={
        <>
          <View style={[styles.card, { backgroundColor: theme.surface }]}>
            <View style={styles.cardTop}>
              <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
                {chosen ? `Rating ${describeRange(chosen)}` : 'All ratings'}
              </Text>
              <Text style={[styles.detail, { color: theme.muted }]}>
                {chosen ? `${solves.length} of ${history.length} solved` : `${history.length} solved`}
              </Text>
            </View>
            <RatingRangePicker
              history={history}
              scale={scale}
              range={range}
              onChange={(next) => setChosen(next.from === scale.from && next.to === scale.to ? null : next)}
            />
          </View>
          <View style={styles.figures}>
            <Figure value={summary && formatTime(summary.averageSeconds)} label="Average time" />
            <Figure value={summary?.bestSeconds != null ? formatTime(summary.bestSeconds) : null} label="Best time" />
            <Figure value={summary && summary.averageHearts.toFixed(1)} label="Avg. hearts" />
          </View>
        </>
      }
      ListEmptyComponent={
        <Text style={[styles.emptyText, { color: theme.muted }]}>You haven’t solved any puzzles with these ratings.</Text>
      }
      renderItem={({ item, index }) => (
        <SolveRow solve={item} today={today} first={index === 0} last={index === solves.length - 1} />
      )}
    />
  );
}

const describeRange = ({ from, to }: RatingRange) =>
  from === to ? formatRating(from) : `${formatRating(from)} to ${formatRating(to)}`;

function Figure({ value, label }: { value: string | null; label: string }) {
  const theme = useTheme();
  return (
    <View accessible accessibilityLabel={`${label}: ${value ?? 'none'}`} style={styles.figure}>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3} style={[styles.value, { color: theme.ink }]}>
        {value ?? '–'}
      </Text>
      <Text maxFontSizeMultiplier={1.3} style={[styles.detail, { color: theme.muted }]}>
        {label}
      </Text>
    </View>
  );
}

function SolveRow({ solve, today, first, last }: { solve: Solve; today: DateKey; first: boolean; last: boolean }) {
  const theme = useTheme();
  const { rating, day, seconds, hearts, hints, tries, daily } = solve;
  const details = [daily && 'Daily', hints && countHints(hints), tries > 1 && `${tries} tries`].filter(Boolean).join(', ');
  return (
    <View
      accessible
      style={[styles.rowCard, first && styles.first, last && styles.last, { backgroundColor: theme.surface }]}>
      <View style={[styles.row, !first && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line }]}>
        <View style={[styles.badge, { backgroundColor: mix(theme.accent, theme.surface, 0.9) }]}>
          <Text maxFontSizeMultiplier={1.3} style={[styles.rating, { color: theme.accent }]}>
            {formatRating(rating)}
          </Text>
        </View>
        <View style={styles.rowText}>
          <Text style={[styles.day, { color: theme.ink }]}>{formatRecentDay(day, today)}</Text>
          {details ? <Text style={[styles.detail, { color: theme.muted }]}>{details}</Text> : null}
        </View>
        <View accessible accessibilityLabel={hearts === 1 ? '1 heart left' : `${hearts} hearts left`}>
          <HeartNumber hearts={hearts} />
        </View>
        <Text style={[styles.time, { color: theme.ink }]}>{formatTime(seconds)}</Text>
      </View>
    </View>
  );
}

const RADIUS = 24;

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingTop: 8, width: '100%', maxWidth: 560, alignSelf: 'center' },
  card: { borderRadius: RADIUS, padding: 20 },
  cardTop: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 14 },
  title: { fontSize: 17, fontWeight: '700' },
  centered: { textAlign: 'center' },
  detail: { fontSize: 14, lineHeight: 19 },
  // As wide as their text, so that the gaps between them are the same.
  figures: { flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginVertical: 18, paddingHorizontal: 20 },
  figure: { flexShrink: 1 },
  value: { fontSize: 28, lineHeight: 34, fontWeight: '700', letterSpacing: -0.6 },
  rowCard: { paddingHorizontal: 20 },
  first: { borderTopLeftRadius: RADIUS, borderTopRightRadius: RADIUS, paddingTop: 4 },
  last: { borderBottomLeftRadius: RADIUS, borderBottomRightRadius: RADIUS, paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 10 },
  badge: { minWidth: 44, height: 32, borderRadius: 10, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  rating: { fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] },
  rowText: { flex: 1 },
  day: { fontSize: 16 },
  // Wide enough for 59:59, so that the hearts line up.
  time: { minWidth: 46, textAlign: 'right', fontSize: 16, fontWeight: '600', fontVariant: ['tabular-nums'] },
  empty: { flex: 1, justifyContent: 'center', gap: 6, padding: 40 },
  emptyText: { fontSize: 15, lineHeight: 21, textAlign: 'center' },
});
