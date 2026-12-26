import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { HINT_COST } from '../game/daily';
import { canTakeHint, Game, Move } from '../state/reducer';
import { useTheme } from '../theme';

type Props = { game: Game; width: number; hints: boolean; disabled: boolean; onMove: (move: Move) => void };

const DIGITS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function Controls({ game, width, hints, disabled, onMove }: Props) {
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
        {hints ? (
          <Tool
            icon="zap"
            label="Hint"
            hearts={game.date === null ? 0 : HINT_COST}
            disabled={disabled || !canTakeHint(game)}
            onPress={() => onMove({ type: 'hint' })}
          />
        ) : null}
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
  /** How many hearts it takes, shown on its corner. */
  hearts?: number;
  disabled: boolean;
};

function Tool({ icon, label, onPress, active, hearts = 0, disabled }: ToolProps) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={hearts ? `${label}, takes ${hearts} hearts` : label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.tool, { opacity: disabled ? 0.3 : 1 }]}>
      {({ pressed }) => (
        <>
          <View
            style={[
              styles.toolIcon,
              { backgroundColor: active ? theme.accent : pressed ? theme.pressed : theme.surface },
            ]}>
            <Feather name={icon} size={20} color={active ? theme.background : theme.ink} />
            {hearts ? (
              <View style={[styles.cost, { backgroundColor: theme.accent, borderColor: theme.background }]}>
                <Text allowFontScaling={false} style={[styles.costText, { color: theme.background }]}>
                  {`${hearts} \u2665\uFE0E`}
                </Text>
              </View>
            ) : null}
          </View>
          <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[styles.toolLabel, { color: active ? theme.accent : theme.muted }]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tools: { flexDirection: 'row', justifyContent: 'center', gap: 12 },
  tool: { width: 76, alignItems: 'center', gap: 6 },
  toolIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  cost: { position: 'absolute', top: -5, right: -12, borderRadius: 11, borderWidth: 2, paddingHorizontal: 5 },
  costText: { fontSize: 11, lineHeight: 15, fontWeight: '700' },
  toolLabel: { fontSize: 13, fontWeight: '500' },
  keys: { flexDirection: 'row' },
  key: { flex: 1, height: 62, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  digit: { fontSize: 32, lineHeight: 38, fontWeight: '500' },
});
