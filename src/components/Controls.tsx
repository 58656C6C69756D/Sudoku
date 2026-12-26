import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Game, Move } from '../state/reducer';
import { useTheme } from '../theme';

type Props = { game: Game; width: number; disabled: boolean; onMove: (move: Move) => void };

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function Controls({ game, width, disabled, onMove }: Props) {
  const theme = useTheme();
  const left = DIGITS.map((digit) => Math.max(0, 9 - game.values.filter((value) => value === digit).length));

  return (
    <View style={{ width, gap: 20 }}>
      <View style={styles.tools}>
        <Tool icon="corner-up-left" label="Undo" disabled={disabled || !game.history.length} onPress={() => onMove({ type: 'undo' })} />
        <Tool icon="delete" label="Erase" disabled={disabled} onPress={() => onMove({ type: 'erase' })} />
        <Tool
          icon="edit-2"
          label={game.notesMode ? 'Notes on' : 'Notes'}
          active={game.notesMode}
          disabled={disabled}
          onPress={() => onMove({ type: 'toggleNotes' })}
        />
      </View>
      <View style={styles.keys}>
        {DIGITS.map((digit) => (
          <Pressable
            key={digit}
            accessibilityRole="button"
            accessibilityLabel={`${game.notesMode ? 'Note' : 'Enter'} ${digit}, ${left[digit - 1]} left`}
            disabled={disabled}
            onPress={() => onMove({ type: 'digit', digit })}
            style={({ pressed }) => [
              styles.key,
              {
                backgroundColor: pressed ? theme.pressed : 'transparent',
                opacity: disabled || !left[digit - 1] ? 0.25 : 1,
              },
            ]}>
            <Text allowFontScaling={false} style={[styles.digit, { color: game.notesMode ? theme.muted : theme.accent }]}>
              {digit}
            </Text>
            <Text allowFontScaling={false} style={{ color: theme.muted, fontSize: 12 }}>
              {left[digit - 1]}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

type ToolProps = {
  icon: ComponentProps<typeof Feather>['name'];
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled: boolean;
};

function Tool({ icon, label, onPress, active, disabled }: ToolProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.tool, { opacity: disabled ? 0.3 : 1 }]}>
      {({ pressed }) => (
        <>
          <View
            style={[
              styles.toolIcon,
              { backgroundColor: active ? theme.ink : pressed ? theme.pressed : theme.surface },
            ]}>
            <Feather name={icon} size={20} color={active ? theme.background : theme.ink} />
          </View>
          <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.toolLabel, { color: active ? theme.ink : theme.muted }]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tools: { flexDirection: 'row', justifyContent: 'center', gap: 20 },
  tool: { width: 76, alignItems: 'center', gap: 6 },
  toolIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  toolLabel: { fontSize: 13, fontWeight: '500' },
  keys: { flexDirection: 'row' },
  key: { flex: 1, height: 62, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 32, lineHeight: 38, fontWeight: '500' },
});
