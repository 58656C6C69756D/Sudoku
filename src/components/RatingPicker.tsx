import Slider from '@react-native-community/slider';
import { StyleSheet, Text, View } from 'react-native';

import { formatRating } from '../format';
import { RATINGS } from '../game/puzzles';
import { useTheme } from '../theme';
import { describeRating } from './levels';

type Props = { rating: number; onChange: (rating: number) => void };

/** A slider that stops at every rating there are puzzles for. */
export function RatingPicker({ rating, onChange }: Props) {
  const theme = useTheme();
  const { name, detail } = describeRating(rating);
  const last = RATINGS.length - 1;
  return (
    <View style={styles.picker}>
      <Text maxFontSizeMultiplier={1.3} style={[styles.rating, { color: theme.ink }]}>
        {formatRating(rating)}
      </Text>
      <Text style={[styles.name, { color: theme.ink }]}>{name}</Text>
      <Text style={[styles.detail, { color: theme.muted }]}>{detail}</Text>
      <Slider
        accessibilityLabel="Rating"
        accessibilityUnits={formatRating(rating)}
        minimumValue={0}
        maximumValue={last}
        step={1}
        value={Math.max(0, RATINGS.indexOf(rating))}
        onValueChange={(place) => onChange(RATINGS[Math.round(place)])}
        minimumTrackTintColor={theme.accent}
        maximumTrackTintColor={theme.line}
        thumbTintColor={theme.accent}
        style={styles.track}
      />
      <View style={styles.ends}>
        {[0, last].map((place) => (
          <Text key={place} style={[styles.detail, { color: theme.muted }]}>
            {formatRating(RATINGS[place])}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  picker: { marginTop: -12, marginBottom: 16 },
  rating: { fontSize: 56, fontWeight: '700', textAlign: 'center', fontVariant: ['tabular-nums'] },
  name: { fontSize: 17, fontWeight: '600', textAlign: 'center' },
  detail: { fontSize: 14, lineHeight: 20, textAlign: 'center' },
  track: { height: 40, marginTop: 12 },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
});
