import { useRef, useState } from 'react';
import { AccessibilityActionEvent, GestureResponderEvent, StyleSheet, Text, View } from 'react-native';

import { mix } from '../color';
import { formatRating } from '../format';
import { isInRange, rangeAfterDrag, RatingRange, Solve } from '../state/history';
import { useTheme } from '../theme';

type End = keyof RatingRange;

type Props = {
  history: Solve[];
  scale: RatingRange;
  range: RatingRange;
  onChange: (range: RatingRange) => void;
};

const BARS_HEIGHT = 66;
const THUMB = 26;
const ACTIONS = [{ name: 'increment' }, { name: 'decrement' }];
const ENDS: { end: End; label: string }[] = [
  { end: 'from', label: 'Lowest rating' },
  { end: 'to', label: 'Highest rating' },
];

/** Ratings have one decimal, so counting in tenths keeps them exact. */
const toTenths = (rating: number) => Math.round(rating * 10);

/** A bar for each rating with how many puzzles were solved, over a slider with two ends. */
export function RatingRangePicker({ history, scale, range, onChange }: Props) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  /** The end being dragged, and how far the finger's place on the page is from its place on the slider. */
  const drag = useRef<{ end: End | null; offset: number }>({ end: null, offset: 0 });

  const first = toTenths(scale.from);
  const count = toTenths(scale.to) - first + 1;
  const ratings = Array.from({ length: count }, (_, i) => (first + i) / 10);
  const solved = new Map<number, number>();
  for (const { rating } of history) solved.set(rating, (solved.get(rating) ?? 0) + 1);
  const most = Math.max(3, ...solved.values());

  // The thumbs' centers keep half a thumb away from the edges, and the bars line up with them.
  const step = count > 1 ? (width - THUMB) / (count - 1) : 0;
  const placeOf = (rating: number) => THUMB / 2 + (toTenths(rating) - first) * step;
  const ratingAt = (x: number) => {
    const place = Math.round((x - THUMB / 2) / step);
    return (first + Math.max(0, Math.min(count - 1, place))) / 10;
  };

  const move = (end: End, rating: number) => {
    const next = rangeAfterDrag(range, end, rating);
    if (next.from !== range.from || next.to !== range.to) onChange(next);
  };

  /** The end closest to the finger. When both are in one place, the finger's side decides, once it's off them. */
  const endFor = (x: number): End | null => {
    const from = Math.abs(x - placeOf(range.from));
    const to = Math.abs(x - placeOf(range.to));
    if (from !== to) return from < to ? 'from' : 'to';
    const rating = ratingAt(x);
    if (rating === range.from) return null;
    return rating < range.from ? 'from' : 'to';
  };

  const follow = (x: number) => {
    drag.current.end ??= endFor(x);
    if (drag.current.end) move(drag.current.end, ratingAt(x));
  };

  const start = ({ nativeEvent }: GestureResponderEvent) => {
    drag.current = { end: null, offset: nativeEvent.locationX - nativeEvent.pageX };
    follow(nativeEvent.locationX);
  };

  const changeByStep = (end: End, { nativeEvent }: AccessibilityActionEvent) => {
    const by = nativeEvent.actionName === 'increment' ? 1 : -1;
    const tenths = Math.max(first, Math.min(first + count - 1, toTenths(range[end]) + by));
    move(end, tenths / 10);
  };

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      <View style={styles.bars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {width
          ? ratings.map((rating) => {
              const puzzles = solved.get(rating);
              if (!puzzles) return null;
              const barWidth = Math.min(10, Math.max(2, step - 1.5));
              return (
                <View
                  key={rating}
                  style={[
                    styles.bar,
                    {
                      left: placeOf(rating) - barWidth / 2,
                      width: barWidth,
                      height: (puzzles / most) * BARS_HEIGHT,
                      backgroundColor: isInRange(rating, range) ? theme.accent : mix(theme.line, theme.muted, 0.3),
                    },
                  ]}
                />
              );
            })
          : null}
      </View>
      <View
        style={styles.slider}
        onStartShouldSetResponder={() => width > 0}
        onMoveShouldSetResponder={() => width > 0}
        onResponderTerminationRequest={() => false}
        onResponderGrant={start}
        onResponderMove={({ nativeEvent }) => follow(nativeEvent.pageX + drag.current.offset)}>
        <View style={[styles.track, { backgroundColor: theme.line }]} />
        {width ? (
          <>
            <View
              style={[
                styles.track,
                { left: placeOf(range.from), right: width - placeOf(range.to), backgroundColor: theme.accent },
              ]}
            />
            {ENDS.map(({ end, label }) => (
              <View
                key={end}
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel={label}
                accessibilityValue={{ text: formatRating(range[end]) }}
                accessibilityActions={ACTIONS}
                onAccessibilityAction={(event) => changeByStep(end, event)}
                style={[
                  styles.thumb,
                  { left: placeOf(range[end]) - THUMB / 2, borderColor: theme.accent, backgroundColor: theme.background },
                ]}
              />
            ))}
          </>
        ) : null}
      </View>
      <View style={styles.ends}>
        <Text style={[styles.end, { color: theme.muted }]}>{formatRating(scale.from)}</Text>
        <Text style={[styles.end, { color: theme.muted }]}>{formatRating(scale.to)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { height: BARS_HEIGHT },
  bar: { position: 'absolute', bottom: 0, borderRadius: 2.5 },
  slider: { height: 44, justifyContent: 'center' },
  // Touches have to land on the slider itself, because their place is measured from what they land on.
  track: { position: 'absolute', left: 0, right: 0, height: 4, borderRadius: 2, pointerEvents: 'none' },
  thumb: {
    position: 'absolute',
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    borderWidth: 2.5,
    pointerEvents: 'none',
  },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
  end: { fontSize: 13 },
});
