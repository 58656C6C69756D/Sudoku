import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { SvgXml } from 'react-native-svg';

import { useTheme } from '../theme';
import { FLAME_RATIO, flameStyles, numberSize } from './Flame';
import { flameSvg } from './flameSvg';

/** When the flame starts to fill, after the medal has landed. In milliseconds. */
const START = 950;
/** How long it all takes. In seconds, like the times below. */
const LENGTH = 1.2;

const WIDTH = 72;
const HEIGHT = WIDTH * FLAME_RATIO;
const NUMBER_HEIGHT = HEIGHT * 0.4;

/** How far something is that starts at a time and takes a while, from 0 to 1, speeding up and slowing down. */
function progress(time: number, start: number, length: number) {
  'worklet';
  const t = Math.min(1, Math.max(0, (time - start) / length));
  return t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
}

/** After the daily puzzle is solved: color rises through yesterday's gray flame, and its number counts today. */
export function StreakCelebration({ streak }: { streak: number }) {
  const theme = useTheme();
  const time = useSharedValue(0);
  useEffect(() => {
    time.set(withDelay(START, withTiming(LENGTH, { duration: LENGTH * 1000, easing: Easing.linear })));
  }, [time]);

  const stretch = useAnimatedStyle(() => {
    const amount = Math.sin(progress(time.get(), 0.65, 0.45) * Math.PI) * 0.07;
    return { transform: [{ scaleY: 1 + amount }, { scaleX: 1 - amount / 2 }] };
  });
  const color = useAnimatedStyle(() => ({ height: HEIGHT * progress(time.get(), 0, 0.8) }));
  const before = useAnimatedStyle(() => {
    const rolled = progress(time.get(), 0.3, 0.5);
    return { opacity: 1 - rolled, transform: [{ translateY: -rolled * NUMBER_HEIGHT }] };
  });
  const now = useAnimatedStyle(() => {
    const rolled = progress(time.get(), 0.3, 0.5);
    return { opacity: rolled, transform: [{ translateY: (1 - rolled) * NUMBER_HEIGHT }] };
  });
  const text = useAnimatedStyle(() => {
    const shown = progress(time.get(), 0.6, 0.45);
    return { opacity: shown, transform: [{ translateY: (1 - shown) * 8 }] };
  });

  const caption = streak === 1 ? 'New streak' : 'days in a row';
  return (
    <View accessible accessibilityLabel={streak === 1 ? caption : `${streak} ${caption}`} style={styles.column}>
      <Animated.View style={[styles.flame, stretch]}>
        <SvgXml xml={flameSvg(streak - 1, false)} width={WIDTH} height={HEIGHT} />
        <Animated.View style={[styles.color, color]}>
          <View style={styles.lit}>
            <SvgXml xml={flameSvg(streak, true)} width={WIDTH} height={HEIGHT} />
          </View>
        </Animated.View>
        <View style={styles.window}>
          <Animated.View style={[styles.number, before]}>
            <Count streak={streak - 1} />
          </Animated.View>
          <Animated.View style={[styles.number, now]}>
            <Count streak={streak} />
          </Animated.View>
        </View>
      </Animated.View>
      <Animated.Text style={[styles.text, { color: theme.ink }, text]}>{caption}</Animated.Text>
    </View>
  );
}

function Count({ streak }: { streak: number }) {
  return (
    <Text allowFontScaling={false} style={[flameStyles.digits, { fontSize: numberSize(streak, WIDTH) }]}>
      {streak}
    </Text>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: 'center', alignItems: 'center', gap: 8, marginBottom: 20 },
  flame: { width: WIDTH, height: HEIGHT, transformOrigin: '50% 100%' },
  color: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  lit: { position: 'absolute', left: 0, bottom: 0 },
  window: { position: 'absolute', left: 0, right: 0, top: HEIGHT * 0.49, height: NUMBER_HEIGHT, overflow: 'hidden' },
  number: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  text: { fontSize: 20, fontWeight: '700' },
});
