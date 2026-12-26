import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FlipInEasyY,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { DailyDifficulty, MAX_ERRORS, Medal as MedalType, medalForErrors } from '../game/daily';
import type { Game } from '../state/reducer';
import { useTheme } from '../theme';
import { Medal } from './Medal';

const HEART =
  'M12 21S2 14.8 2 8.2C2 4.8 4.6 2.4 7.6 2.4C9.5 2.4 11.1 3.4 12 4.9C12.9 3.4 14.5 2.4 16.4 2.4C19.4 2.4 22 4.8 22 8.2C22 14.8 12 21 12 21Z';
/** The same heart in two halves, with a jagged edge between them. */
const LEFT_HALF = 'M12 21S2 14.8 2 8.2C2 4.8 4.6 2.4 7.6 2.4C9.5 2.4 11.1 3.4 12 4.9L10 9L13.5 12.5L10.5 16Z';
const RIGHT_HALF = 'M12 4.9C12.9 3.4 14.5 2.4 16.4 2.4C19.4 2.4 22 4.8 22 8.2C22 14.8 12 21 12 21L10.5 16L13.5 12.5L10 9Z';

const SIZE = 21;
const BREAK = 750;
/** A hint takes two hearts, which break one after the other. */
const BETWEEN = 160;

const NAMES: Record<MedalType, string> = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze', iron: 'Iron', failed: 'No' };

/** A heart for each mistake that's left. The daily puzzle also shows the medal it would earn if it were solved now. */
export function Hearts({ game }: { game: Game }) {
  const left = Math.max(0, MAX_ERRORS - game.tryErrors);
  /** Only the daily puzzle has medals, and it takes only the daily levels. */
  const medal = game.date === null ? null : medalForErrors(game.errors);
  /** The latest change, so that the hearts it took can break. */
  const [change, setChange] = useState({ id: 0, before: left, left });
  if (change.left !== left) setChange({ id: change.id + 1, before: change.left, left });

  return (
    <View
      accessible
      accessibilityLabel={`${medal ? `${NAMES[medal]} medal so far, ` : ''}${left} of ${MAX_ERRORS} hearts left`}
      style={styles.row}>
      {medal ? (
        <Animated.View key={medal} entering={change.id ? FlipInEasyY.duration(450) : undefined}>
          <Medal medal={medal} difficulty={game.difficulty as DailyDifficulty} size={32} />
        </Animated.View>
      ) : null}
      <View style={styles.hearts}>
        {Array.from({ length: MAX_ERRORS }, (_, i) => (
          <View key={i} style={styles.heart}>
            <Heart full={i < left} />
            {i >= left && i < change.before ? (
              <BreakingHeart key={change.id} delay={(change.before - 1 - i) * BETWEEN} />
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

function Heart({ full }: { full: boolean }) {
  const theme = useTheme();
  return (
    <Svg width={SIZE} height={SIZE} viewBox="0 0 24 24">
      <Path
        d={HEART}
        fill={full ? theme.accent : theme.surface}
        stroke={full ? theme.accent : theme.line}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** Swells, splits, and falls away in two halves. It plays once, when it's mounted. */
function BreakingHeart({ delay }: { delay: number }) {
  const time = useSharedValue(0);
  useEffect(() => {
    time.set(withDelay(delay, withTiming(1, { duration: BREAK, easing: Easing.linear })));
  }, [time, delay]);
  return (
    <>
      <Half path={LEFT_HALF} side={-1} time={time} />
      <Half path={RIGHT_HALF} side={1} time={time} />
    </>
  );
}

function Half({ path, side, time }: { path: string; side: -1 | 1; time: SharedValue<number> }) {
  const theme = useTheme();
  const style = useAnimatedStyle(() => {
    const swell = Math.sin(Math.min(1, time.get() / 0.3) * Math.PI) * 0.25;
    const fall = Math.max(0, (time.get() - 0.25) / 0.75);
    return {
      opacity: 1 - fall * fall,
      transform: [
        { translateX: side * fall * 8 },
        { translateY: fall * fall * 16 },
        { rotate: `${side * fall * 35}deg` },
        { scale: 1 + swell },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width={SIZE} height={SIZE} viewBox="0 0 24 24">
        <Path d={path} fill={theme.accent} stroke={theme.accent} strokeWidth={0.8} strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hearts: { flexDirection: 'row', gap: 3 },
  heart: { width: SIZE, height: SIZE },
});
