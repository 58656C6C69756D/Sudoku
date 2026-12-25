import type { Dispatch } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Action, Game } from '../state/reducer';
import { useTheme } from '../theme';

type Props = { game: Game; width: number; disabled: boolean; dispatch: Dispatch<Action> };

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const GAP = 6;

export function Controls({ game, width, disabled, dispatch }: Props) {
  const theme = useTheme();
  const left = DIGITS.map((digit) => 9 - game.values.filter((value) => value === digit).length);
  const keyWidth = (width - GAP * 8) / 9;

  return (
    <View style={{ width, gap: 14 }}>
      <View style={styles.tools}>
        <Tool label="Undo" disabled={disabled || !game.history.length} onPress={() => dispatch({ type: 'undo' })} />
        <Tool label="Erase" disabled={disabled} onPress={() => dispatch({ type: 'erase' })} />
        <Tool
          label={game.notesMode ? 'Notes on' : 'Notes'}
          active={game.notesMode}
          disabled={disabled}
          onPress={() => dispatch({ type: 'toggleNotes' })}
        />
        <Tool label="Hint" disabled={disabled} onPress={() => dispatch({ type: 'hint' })} />
      </View>
      <View style={styles.keys}>
        {DIGITS.map((digit) => {
          const remaining = Math.max(0, left[digit - 1]);
          return (
            <Pressable
              key={digit}
              accessibilityRole="button"
              accessibilityLabel={`${game.notesMode ? 'Note' : 'Enter'} ${digit}, ${remaining} left`}
              disabled={disabled}
              onPress={() => dispatch({ type: 'digit', digit })}
              style={({ pressed }) => [
                styles.key,
                {
                  width: keyWidth,
                  backgroundColor: pressed ? theme.match : theme.surface,
                  opacity: disabled || !remaining ? 0.35 : 1,
                },
              ]}>
              <Text
                allowFontScaling={false}
                style={{ color: game.notesMode ? theme.muted : theme.accent, fontSize: 27, fontWeight: '600' }}>
                {digit}
              </Text>
              <Text allowFontScaling={false} style={{ color: theme.muted, fontSize: 12 }}>
                {remaining}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

type ToolProps = { label: string; onPress: () => void; active?: boolean; disabled: boolean };

function Tool({ label, onPress, active, disabled }: ToolProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tool,
        {
          backgroundColor: active ? theme.marker : pressed ? theme.match : theme.surface,
          opacity: disabled ? 0.4 : 1,
        },
      ]}>
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
        style={[styles.toolLabel, { color: active ? theme.onMarker : theme.ink }]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tools: { flexDirection: 'row', gap: 8 },
  tool: { flex: 1, minHeight: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  toolLabel: { fontSize: 15, fontWeight: '600' },
  keys: { flexDirection: 'row', gap: GAP },
  key: { height: 64, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
