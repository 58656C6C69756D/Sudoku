import { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { flameSvg } from './flameSvg';

type Props = {
  streak: number;
  /** Whether today's puzzle is solved. Until then the flame is gray. */
  lit: boolean;
  size: number;
  /** Off while the screen is hidden, so the phone can rest. */
  moving?: boolean;
};

/** A flame's height for its width. */
export const FLAME_RATIO = 72 / 64;

/** The size of the number in a flame. Longer numbers are smaller. */
export const numberSize = (streak: number, width: number) =>
  width * (streak > 99 ? 0.22 : streak > 9 ? 0.29 : 0.34);

const ease = Easing.inOut(Easing.sin);

/** The streak's flame, flickering, with the number of days in it. Animations respect reduced motion. */
export function Flame({ streak, lit, size, moving = true }: Props) {
  const xml = useMemo(() => flameSvg(streak, lit), [streak, lit]);
  const flicker = useSharedValue(0);

  useEffect(() => {
    if (!moving || !lit) {
      flicker.set(withTiming(0));
      return;
    }
    const to = (value: number, duration: number) => withTiming(value, { duration, easing: ease });
    flicker.set(withRepeat(withSequence(to(1, 420), to(-0.6, 380), to(0.5, 300), to(-1, 460), to(0, 340)), -1));
  }, [flicker, moving, lit]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { scaleY: 1 + flicker.get() * 0.05 },
      { scaleX: 1 - flicker.get() * 0.03 },
      { rotate: `${flicker.get() * 2.5}deg` },
    ],
  }));

  const height = size * FLAME_RATIO;
  return (
    <View
      accessible
      accessibilityLabel={`Streak ${streak} ${streak === 1 ? 'day' : 'days'}`}
      style={{ width: size, height }}>
      <Animated.View style={[flameStyles.flame, style]}>
        <SvgXml xml={xml} width={size} height={height} />
      </Animated.View>
      <View style={[flameStyles.number, { top: height * 0.49, height: height * 0.4 }]}>
        <Text
          allowFontScaling={false}
          style={[flameStyles.digits, { fontSize: numberSize(streak, size) }]}>
          {streak}
        </Text>
      </View>
    </View>
  );
}

export const flameStyles = StyleSheet.create({
  flame: { transformOrigin: '50% 100%' },
  number: { position: 'absolute', left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  digits: { color: '#3A1B06', fontWeight: '800', fontVariant: ['tabular-nums'] },
});
