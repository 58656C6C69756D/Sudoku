import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { useAppState } from '../state/AppStateProvider';
import type { Settings } from '../state/reducer';
import { useTheme } from '../theme';

const OPTIONS: { setting: keyof Settings; title: string; detail: string }[] = [
  {
    setting: 'showMistakes',
    title: 'Show mistakes',
    detail: 'Mark a wrong digit as soon as you enter it. When this is off, only repeated digits are marked.',
  },
  {
    setting: 'highlightMatches',
    title: 'Highlight matching digits',
    detail: 'Select a digit to see everywhere else it appears.',
  },
  { setting: 'haptics', title: 'Vibration', detail: 'Feel a light tap with each move.' },
];

export default function SettingsScreen() {
  const theme = useTheme();
  const [{ settings }, dispatch] = useAppState();
  const [confirming, setConfirming] = useState(false);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      {OPTIONS.map(({ setting, title, detail }) => (
        <View key={setting} style={[styles.row, { backgroundColor: theme.surface }]}>
          <View style={styles.text}>
            <Text style={[styles.title, { color: theme.ink }]}>{title}</Text>
            <Text style={[styles.detail, { color: theme.muted }]}>{detail}</Text>
          </View>
          <Switch
            accessibilityLabel={title}
            value={settings[setting]}
            onValueChange={(value) => dispatch({ type: 'setSetting', setting, value })}
            trackColor={{ true: theme.accent, false: theme.thinLine }}
          />
        </View>
      ))}
      <Button kind="plain" label="Reset statistics" onPress={() => setConfirming(true)} />

      <Dialog
        visible={confirming}
        title="Reset statistics?"
        message="This clears your solved counts and best times. You can't undo it."
        onClose={() => setConfirming(false)}>
        <Button
          label="Reset statistics"
          onPress={() => {
            dispatch({ type: 'resetStats' });
            setConfirming(false);
          }}
        />
        <Button kind="plain" label="Cancel" onPress={() => setConfirming(false)} />
      </Dialog>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 10, width: '100%', maxWidth: 560, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderRadius: 14 },
  text: { flex: 1 },
  title: { fontSize: 17, fontWeight: '600' },
  detail: { fontSize: 14, lineHeight: 20, marginTop: 2 },
});
