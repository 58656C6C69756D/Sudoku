import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

const COLORS = ['#FF7A1A', '#FFAE2B', '#F5452B'];

/** Where each ember starts, how big it is and how long it takes, so they don't move as one. */
const EMBERS = Array.from({ length: 14 }, (_, i) => ({
  left: `${(i * 37 + 9) % 97}%` as const,
  size: 3 + (i % 3) * 1.5,
  duration: 2600 + ((i * 577) % 1900),
  delay: (i * 431) % 2600,
  drift: (i % 2 ? 1 : -1) * (6 + (i % 4) * 4),
  color: COLORS[i % COLORS.length],
}));

/** Embers rising behind the daily puzzle's card. A longer streak has more of them. */
export function Embers({ streak, height }: { streak: number; height: number }) {
  const still = useReducedMotion();
  if (still || !streak) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {EMBERS.slice(0, Math.min(EMBERS.length, 4 + streak)).map((ember, i) => (
        <Ember key={i} {...ember} height={height} />
      ))}
    </View>
  );
}

function Ember({ left, size, duration, delay, drift, color, height }: (typeof EMBERS)[number] & { height: number }) {
  const rise = useSharedValue(0);
  useEffect(() => {
    rise.set(withDelay(delay, withRepeat(withTiming(1, { duration, easing: Easing.out(Easing.quad) }), -1)));
  }, [rise, delay, duration]);

  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, rise.get() * 8) * (1 - rise.get()) * 0.85,
    transform: [
      { translateY: -rise.get() * height * 0.9 },
      { translateX: Math.sin(rise.get() * Math.PI * 2) * drift },
      { scale: 1 - rise.get() * 0.5 },
    ],
  }));
  return (
    <Animated.View
      style={[{ position: 'absolute', bottom: -size, left, width: size, height: size, borderRadius: size, backgroundColor: color }, style]}
    />
  );
}
