import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../theme';
import { HEART } from './Heart';

const SIZE = 28;

/** A full heart with the number of hearts in it. */
export function HeartNumber({ hearts }: { hearts: number }) {
  const theme = useTheme();
  return (
    <View style={styles.heart}>
      <Svg width={SIZE} height={SIZE} viewBox="0 0 24 24" style={styles.shape}>
        <Path d={HEART} fill={theme.accent} />
      </Svg>
      <Text allowFontScaling={false} style={[styles.number, { color: theme.background }]}>
        {hearts}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  heart: { width: SIZE, height: SIZE, alignItems: 'center' },
  shape: { position: 'absolute' },
  // The heart is widest above its middle, so the number sits there.
  number: { fontSize: 13, lineHeight: 24, fontWeight: '700' },
});
