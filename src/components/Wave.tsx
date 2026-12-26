import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colOf, Grid, rowOf } from '../game/grid';
import type { Theme } from '../theme';

/** Milliseconds it takes to reach the next cell, and how long each cell stays lit. */
const STEP = 45;
const CELL = 420;
const SOLVED_STEP = 70;
const SOLVED_CELL = 520;

const distance = (a: number, b: number) => Math.hypot(rowOf(a) - rowOf(b), colOf(a) - colOf(b));

/** The time the longest wave over the solved board takes, from one corner to the opposite one. */
export const SOLVED_WAVE = SOLVED_CELL + SOLVED_STEP * distance(0, 80);

/** Rises from 0 to 1 and falls back. */
function brightness(time: number, start: number, length: number) {
  'worklet';
  const progress = Math.min(1, Math.max(0, (time - start) / length));
  return Math.sin(progress * Math.PI);
}

type Props = {
  cells: number[];
  /** The cell it spreads from. */
  origin: number;
  /** The whole puzzle gets a slower wave in a stronger color. */
  solved: boolean;
  values: Grid;
  size: number;
  /** Where a row or column starts on the board. */
  offset: (index: number) => number;
  theme: Theme;
};

/** Lights up completed cells, spreading from the last digit. It plays once, when it's mounted. */
export function Wave({ cells, origin, solved, values, size, offset, theme }: Props) {
  const step = solved ? SOLVED_STEP : STEP;
  const length = solved ? SOLVED_CELL : CELL;
  const total = length + step * Math.max(...cells.map((cell) => distance(cell, origin)));
  const time = useSharedValue(0);

  useEffect(() => {
    time.set(withTiming(total, { duration: total, easing: Easing.linear }));
  }, [time, total]);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}>
      {cells.map((cell) => (
        <LitCell
          key={cell}
          digit={values[cell]}
          left={offset(colOf(cell))}
          top={offset(rowOf(cell))}
          size={size}
          background={solved ? theme.accent : theme.selected}
          color={solved ? theme.background : theme.accent}
          time={time}
          start={distance(cell, origin) * step}
          length={length}
        />
      ))}
    </View>
  );
}

type LitCellProps = {
  digit: number;
  left: number;
  top: number;
  size: number;
  background: string;
  color: string;
  time: SharedValue<number>;
  start: number;
  length: number;
};

function LitCell({ digit, left, top, size, background, color, time, start, length }: LitCellProps) {
  // Each style has to read the time itself, or it wouldn't update when the time changes.
  const cellStyle = useAnimatedStyle(() => ({ opacity: brightness(time.get(), start, length) }));
  const digitStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + brightness(time.get(), start, length) * 0.2 }],
  }));
  return (
    <Animated.View style={[styles.cell, { left, top, width: size, height: size, backgroundColor: background }, cellStyle]}>
      <Animated.Text
        allowFontScaling={false}
        style={[{ color, fontSize: size * 0.6, lineHeight: size * 0.78, fontWeight: '600' }, digitStyle]}>
        {digit}
      </Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  cell: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
