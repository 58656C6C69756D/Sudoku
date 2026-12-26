import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { colOf, Grid, rowOf } from '../game/grid';
import { useTheme } from '../theme';

/** Waits until the screen has slid in. In seconds, like all times here. */
const WAIT = 0.25;
const LENGTH = 1.9;
/** How long it all takes, in milliseconds. */
export const INTRO = (WAIT + LENGTH) * 1000;

type Props = {
  puzzle: Grid;
  size: number;
  cellSize: number;
  /** Where a row or column starts on the board. */
  offset: (index: number) => number;
  thick: number;
  thin: number;
  radius: number;
};

/** How far something is that starts at a time and takes a while, from 0 to 1. */
function progress(time: number, start: number, length: number) {
  'worklet';
  return Math.min(1, Math.max(0, (time - start) / length));
}

const slowDown = (t: number) => {
  'worklet';
  return 1 - (1 - t) ** 3;
};

/**
 * Covers the board while a new puzzle appears: the lines grow from the middle, then the digits drop
 * in from the top row down. It ends as the board looks, and blocks touches until it's removed.
 */
export function BoardIntro({ puzzle, size, cellSize, offset, thick, thin, radius }: Props) {
  const theme = useTheme();
  const time = useSharedValue(0);
  useEffect(() => {
    time.set(withDelay(WAIT * 1000, withTiming(LENGTH, { duration: LENGTH * 1000, easing: Easing.linear })));
  }, [time]);

  const corners = useAnimatedStyle(() => ({ opacity: progress(time.get(), 0.7, 0.15) }));
  const inner = [1, 2, 3, 4, 5, 6, 7, 8].map((index) => {
    const isThick = index % 3 === 0;
    return {
      at: offset(index) - (isThick ? thick : thin),
      width: isThick ? thick : thin,
      color: isThick ? theme.boardLine : theme.line,
      start: isThick ? 0.25 : Math.abs(index - 4.5) * 0.05,
      length: isThick ? 0.6 : 0.45,
    };
  });
  // Thin lines come first, so that the thick ones cross over them.
  const lines = [...inner].sort((a, b) => a.width - b.width);
  const edge = { color: theme.boardLine, start: 0.25, length: 0.6, width: thick, time };
  const side = size - 2 * radius;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { backgroundColor: theme.background }]}>
      {lines.map(({ at, ...line }) => (
        <View key={at} style={StyleSheet.absoluteFill}>
          <Line {...line} time={time} left={at} top={0} span={size} vertical from="50%" />
          <Line {...line} time={time} left={0} top={at} span={size} from="50%" />
        </View>
      ))}
      <Line {...edge} left={radius} top={0} span={side} from="0%" />
      <Line {...edge} left={size - thick} top={radius} span={side} vertical from="0%" />
      <Line {...edge} left={radius} top={size - thick} span={side} from="100%" />
      <Line {...edge} left={0} top={radius} span={side} vertical from="100%" />
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { borderWidth: thick, borderColor: theme.boardLine, borderRadius: radius },
          corners,
        ]}
      />
      {puzzle.map((digit, cell) =>
        digit ? (
          <Digit
            key={cell}
            digit={digit}
            color={theme.ink}
            size={cellSize}
            left={offset(colOf(cell))}
            top={offset(rowOf(cell))}
            start={0.75 + rowOf(cell) * 0.07 + colOf(cell) * 0.022}
            time={time}
          />
        ) : null,
      )}
    </View>
  );
}

type LineProps = {
  left: number;
  top: number;
  span: number;
  width: number;
  vertical?: boolean;
  /** The place along the line that it grows from. */
  from: '0%' | '50%' | '100%';
  color: string;
  start: number;
  length: number;
  time: SharedValue<number>;
};

function Line({ left, top, span, width, vertical = false, from, color, start, length, time }: LineProps) {
  const style = useAnimatedStyle(() => {
    const scale = slowDown(progress(time.get(), start, length));
    return { transform: [vertical ? { scaleY: scale } : { scaleX: scale }] };
  });
  return (
    <Animated.View
      style={[
        {
          position: 'absolute',
          left,
          top,
          width: vertical ? width : span,
          height: vertical ? span : width,
          backgroundColor: color,
          transformOrigin: vertical ? `50% ${from}` : `${from} 50%`,
        },
        style,
      ]}
    />
  );
}

type DigitProps = {
  digit: number;
  color: string;
  size: number;
  left: number;
  top: number;
  start: number;
  time: SharedValue<number>;
};

function Digit({ digit, color, size, left, top, start, time }: DigitProps) {
  const style = useAnimatedStyle(() => {
    const done = progress(time.get(), start, 0.36);
    // Falls a little too far and settles.
    const landed = 1 + 2.7 * (done - 1) ** 3 + 1.7 * (done - 1) ** 2;
    return { opacity: Math.min(1, done * 3), transform: [{ translateY: (landed - 1) * size * 0.4 }] };
  });
  return (
    <Animated.View style={[styles.digit, { left, top, width: size, height: size }, style]}>
      <Animated.Text
        allowFontScaling={false}
        style={{ color, fontSize: size * 0.6, lineHeight: size * 0.78, fontWeight: '600' }}>
        {digit}
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  digit: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
