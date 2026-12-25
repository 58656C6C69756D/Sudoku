import { Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from '../theme';

type Props = { label: string; onPress: () => void; kind?: 'primary' | 'plain'; disabled?: boolean };

export function Button({ label, onPress, kind = 'primary', disabled = false }: Props) {
  const theme = useTheme();
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        primary && { backgroundColor: theme.accent },
        { opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
      ]}>
      <Text style={[styles.label, { color: primary ? theme.onAccent : theme.accent }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontSize: 17, fontWeight: '600', textAlign: 'center' },
});
