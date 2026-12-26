import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeIn, useSharedValue, withDelay, withTiming, ZoomIn } from 'react-native-reanimated';

import { countDays } from '../format';
import { useTheme } from '../theme';
import { Sparks } from './Embers';
import { Flame } from './Flame';

/** When the flame lights up and counts today, after the medal has landed. */
const LIGHT_UP = 1100;

/** After the daily puzzle is solved: the gray flame from yesterday lights up and counts one more day. */
export function StreakCelebration({ streak }: { streak: number }) {
  const theme = useTheme();
  const [lit, setLit] = useState(false);
  const burst = useSharedValue(0);

  useEffect(() => {
    const timer = setTimeout(() => setLit(true), LIGHT_UP);
    burst.set(withDelay(LIGHT_UP, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) })));
    return () => clearTimeout(timer);
  }, [burst]);

  return (
    <View style={styles.row}>
      <View>
        <Sparks burst={burst} />
        <Animated.View key={lit ? 'lit' : 'unlit'} entering={lit ? ZoomIn.springify() : FadeIn}>
          <Flame streak={lit ? streak : streak - 1} lit={lit} size={60} />
        </Animated.View>
      </View>
      <Animated.Text entering={FadeIn.delay(LIGHT_UP)} style={[styles.text, { color: theme.ink }]}>
        {`${countDays(streak)} in a row`}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignSelf: 'center', alignItems: 'center', gap: 14, marginBottom: 20 },
  text: { fontSize: 20, fontWeight: '700' },
});
