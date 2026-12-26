import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  interpolateColor,
  SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Theme, useTheme } from '../theme';
import { Heart, HEART_SIZE } from './Heart';

type Point = { x: number; y: number };

export type HeartLoss = {
  id: number;
  /** A mistake's dust flies from the digit to the heart, and a hint's from the hearts to the digit. */
  kind: 'mistake' | 'hint';
  cell: number;
  digit: number;
  /** The places of the lost hearts, in the order they go. */
  hearts: number[];
};

type Props = {
  loss: HeartLoss;
  /** The middle of a heart and of the cell, on the area this covers. */
  heartAt: (place: number) => Point;
  cellAt: Point;
  cellSize: number;
};

/** All times are in seconds. */
const LENGTH = 1.6;
/** When a mistake's dust has reached the heart, which then crumbles. */
export const MISTAKE_HIT = 0.72;
/** When a hint's dust has reached the cell and its digit appears. */
const HINT_LANDS = 0.98;
const BETWEEN_HEARTS = 0.14;

/** A number from 0 to 1 that looks random but is always the same, so that rendering again changes nothing. */
function scatter(seed: number): number {
  const value = Math.sin(seed * 127.1 + 3.7) * 43758.5;
  return value - Math.floor(value);
}
const spread = (seed: number, width: number) => (scatter(seed) - 0.5) * width;

type Speck = {
  from: Point;
  /** Pulls the path sideways into a curve. */
  bend: Point;
  to: Point;
  start: number;
  length: number;
  size: number;
  /** Speeds up and slows down on the way, rather than falling. */
  flies: boolean;
  colors: [string, string];
};

const SPECKS = Array.from({ length: 30 }, (_, i) => i);

function bendOf(from: Point, to: Point, by: number): Point {
  const x = to.x - from.x;
  const y = to.y - from.y;
  const distance = Math.hypot(x, y) || 1;
  return { x: (from.x + to.x) / 2 - (y / distance) * by, y: (from.y + to.y) / 2 + (x / distance) * by };
}

/** Where a speck sits in a heart, from its tip up. The heart is narrower towards the tip. */
function placeInHeart(heart: Point, i: number, seed: number) {
  const height = 1 - i / SPECKS.length;
  const width = 17 * (1 - Math.abs(height - 0.35) * 0.9);
  return { height, point: { x: heart.x + spread(seed, width), y: heart.y + (height - 0.5) * 17 } };
}

function mistakeSpecks(cell: Point, heart: Point, { error, accent }: Theme): Speck[] {
  return SPECKS.flatMap((i) => {
    const from = { x: cell.x + spread(i + 90, 12), y: cell.y + spread(i + 190, 16) };
    const to = { x: heart.x + spread(i + 60, 13), y: heart.y + spread(i + 70, 11) };
    const { height, point } = placeInHeart(heart, i, i + 150);
    const drift = spread(i + 20, 12);
    return [
      {
        from,
        to,
        bend: bendOf(from, to, 30 + scatter(i + 5) * 60),
        start: 0.06 + (i / SPECKS.length) * 0.2,
        length: 0.55,
        size: 3.8 + scatter(i) * 1.4,
        flies: true,
        colors: [error, accent],
      },
      {
        from: point,
        bend: { x: point.x + drift / 2, y: point.y },
        to: { x: point.x + drift, y: point.y + 22 },
        start: MISTAKE_HIT + 0.4 * (1 - height),
        length: 0.5,
        size: 3.8,
        flies: false,
        colors: [accent, accent],
      },
    ];
  });
}

function hintSpecks(cell: Point, heart: Point, order: number, { accent }: Theme): Speck[] {
  return SPECKS.map((i) => {
    const { height, point: from } = placeInHeart(heart, i, i + order * 50);
    const to = { x: cell.x + spread(i + 90, 14), y: cell.y + spread(i + 190, 16) };
    return {
      from,
      to,
      bend: bendOf(from, to, -30 - scatter(i + 5) * 60),
      start: 0.1 + order * BETWEEN_HEARTS + 0.32 * (1 - height) + scatter(i) * 0.1,
      length: 0.55,
      size: 3.8 + scatter(i) * 1.4,
      flies: true,
      colors: [accent, accent],
    };
  });
}

/** Shows a heart being lost, over the hearts and the board. It plays once, so it needs a new key for each loss. */
export const HeartDust = memo(function HeartDust({ loss, heartAt, cellAt, cellSize }: Props) {
  const theme = useTheme();
  const still = useReducedMotion();
  const time = useSharedValue(0);
  useEffect(() => {
    time.set(withTiming(LENGTH, { duration: LENGTH * 1000, easing: Easing.linear }));
  }, [time]);
  if (still) return null;

  const isHint = loss.kind === 'hint';
  const specks = loss.hearts.flatMap((place, order) =>
    isHint ? hintSpecks(cellAt, heartAt(place), order, theme) : mistakeSpecks(cellAt, heartAt(place), theme),
  );

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}>
      <CellEffect loss={loss} at={cellAt} size={cellSize} time={time} theme={theme} />
      {loss.hearts.map((place, order) => (
        <CrumblingHeart
          key={place}
          at={heartAt(place)}
          start={isHint ? 0.1 + order * BETWEEN_HEARTS : MISTAKE_HIT}
          length={isHint ? 0.32 : 0.4}
          time={time}
        />
      ))}
      {specks.map((speck, i) => (
        <Dust key={i} {...speck} time={time} />
      ))}
    </View>
  );
});

/** How far something is that starts at a time and takes a while, from 0 to 1. */
function progress(time: number, start: number, length: number) {
  'worklet';
  return Math.min(1, Math.max(0, (time - start) / length));
}

function Dust({ from, bend, to, start, length, size, flies, colors, time }: Speck & { time: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const done = progress(time.get(), start, length);
    const eased = done < 0.5 ? 4 * done ** 3 : 1 - (2 - 2 * done) ** 3 / 2;
    const t = flies ? eased : done;
    const along = (a: number, b: number, c: number) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t ** 2 * c;
    const visible = done > 0 && done < 1;
    return {
      opacity: !visible ? 0 : flies ? Math.min(1, done * 8, (1 - done) * 8) : 1 - done,
      backgroundColor: interpolateColor(done, [0.6, 1], colors),
      transform: [
        { translateX: along(from.x, bend.x, to.x) - size / 2 },
        { translateY: along(from.y, bend.y, to.y) - size / 2 },
        { scale: 1 - done * 0.3 },
      ],
    };
  });
  return <Animated.View style={[styles.dust, { width: size, height: size, borderRadius: size / 2 }, style]} />;
}

type CrumblingHeartProps = { at: Point; start: number; length: number; time: SharedValue<number> };

/** A full heart that vanishes from its tip up, over the empty one. */
function CrumblingHeart({ at, start, length, time }: CrumblingHeartProps) {
  const style = useAnimatedStyle(() => ({ height: HEART_SIZE * (1 - progress(time.get(), start, length)) }));
  return (
    <Animated.View style={[styles.heart, { left: at.x - HEART_SIZE / 2, top: at.y - HEART_SIZE / 2 }, style]}>
      <Heart full />
    </Animated.View>
  );
}

type CellEffectProps = { loss: HeartLoss; at: Point; size: number; time: SharedValue<number>; theme: Theme };

/** A wrong digit shakes. A hint's digit stays hidden until the dust has reached the cell. */
function CellEffect({ loss, at, size, time, theme }: CellEffectProps) {
  const isHint = loss.kind === 'hint';
  const end = isHint ? HINT_LANDS + 0.4 : 0.5;
  const cell = useAnimatedStyle(() => ({ opacity: time.get() < end ? 1 : 0 }));
  const flash = useAnimatedStyle(() => {
    const done = progress(time.get(), HINT_LANDS, 0.4);
    return { opacity: isHint && done > 0 ? (1 - done) * 0.45 : 0 };
  });
  const ring = useAnimatedStyle(() => {
    const done = progress(time.get(), HINT_LANDS, 0.5);
    return { opacity: isHint && done > 0 ? 1 - done : 0, transform: [{ scale: 0.3 + 1.1 * (1 - (1 - done) ** 3) }] };
  });
  const digit = useAnimatedStyle(() => {
    if (isHint) {
      const done = progress(time.get(), HINT_LANDS, 0.3);
      return { opacity: Math.min(1, done * 4), transform: [{ translateX: 0 }, { scale: 0.4 + 0.6 * (1 - (1 - done) ** 3) }] };
    }
    const done = progress(time.get(), 0.05, 0.45);
    return { opacity: 1, transform: [{ translateX: Math.sin(done * Math.PI * 6) * 3 * (1 - done) }, { scale: 1 }] };
  });

  const box = { left: at.x - size / 2, top: at.y - size / 2, width: size, height: size };
  return (
    <>
      <Animated.View style={[styles.cell, box, { backgroundColor: theme.selected }, cell]}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.accent }, flash]} />
        <Animated.Text
          allowFontScaling={false}
          style={[
            { color: isHint ? theme.accent : theme.error, fontSize: size * 0.6, lineHeight: size * 0.78, fontWeight: '500' },
            digit,
          ]}>
          {loss.digit}
        </Animated.Text>
      </Animated.View>
      <Animated.View style={[styles.cell, box, { borderRadius: size, borderWidth: 2, borderColor: theme.accent }, ring]} />
    </>
  );
}

const styles = StyleSheet.create({
  dust: { position: 'absolute', left: 0, top: 0 },
  heart: { position: 'absolute', width: HEART_SIZE, overflow: 'hidden' },
  cell: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
