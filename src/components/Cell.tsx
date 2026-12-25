import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colOf, hasDigit, rowOf } from '../game/grid';
import type { Theme } from '../theme';

export type Highlight = 'selected' | 'match' | 'related' | 'none';

type Props = {
  cell: number;
  size: number;
  value: number;
  notes: number;
  given: boolean;
  wrong: boolean;
  highlight: Highlight;
  /** The digit to pick out among the notes, or 0. */
  matchDigit: number;
  theme: Theme;
  onSelect: (cell: number) => void;
};

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function describe({ cell, value, notes, given, wrong }: Props): string {
  const place = `Row ${rowOf(cell) + 1}, column ${colOf(cell) + 1}`;
  if (value) return `${place}, ${value}${given ? ', given' : ''}${wrong ? ', wrong' : ''}`;
  const noted = DIGITS.filter((digit) => hasDigit(notes, digit));
  return noted.length ? `${place}, notes ${noted.join(' ')}` : `${place}, empty`;
}

export const Cell = memo(function Cell(props: Props) {
  const { cell, size, value, notes, given, wrong, highlight, matchDigit, theme, onSelect } = props;
  const selected = highlight === 'selected';
  const background = selected
    ? theme.marker
    : wrong
      ? theme.errorBackground
      : highlight === 'match'
        ? theme.match
        : highlight === 'related'
          ? theme.related
          : theme.surface;
  // The marker is bright in both themes, so on it the digits always use their light-theme colors.
  const color = selected
    ? wrong
      ? '#A32212'
      : given
        ? theme.onMarker
        : '#075440'
    : wrong
      ? theme.error
      : given
        ? theme.ink
        : theme.accent;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={describe(props)}
      accessibilityState={{ selected }}
      onPressIn={() => onSelect(cell)}
      onPress={() => onSelect(cell)}
      style={[styles.cell, { width: size, height: size, backgroundColor: background }]}>
      {value ? (
        <Text
          allowFontScaling={false}
          style={{ color, fontSize: size * 0.6, lineHeight: size * 0.78, fontWeight: given ? '700' : '500' }}>
          {value}
        </Text>
      ) : notes ? (
        <View style={styles.notes}>
          {DIGITS.map((digit) => (
            <Text
              key={digit}
              allowFontScaling={false}
              style={[
                styles.note,
                {
                  fontSize: size * 0.25,
                  lineHeight: size * 0.31,
                  color: selected ? theme.onMarker : digit === matchDigit ? theme.accent : theme.muted,
                  fontWeight: digit === matchDigit ? '800' : '500',
                },
              ]}>
              {hasDigit(notes, digit) ? digit : ' '}
            </Text>
          ))}
        </View>
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  cell: { alignItems: 'center', justifyContent: 'center' },
  notes: { width: '94%', flexDirection: 'row', flexWrap: 'wrap' },
  note: { width: '33.33%', textAlign: 'center' },
});
