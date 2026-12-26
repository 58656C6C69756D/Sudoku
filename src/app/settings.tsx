import Feather from '@expo/vector-icons/Feather';
import Slider from '@react-native-community/slider';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { vibrateTap } from '../haptics';
import { useAppState } from '../state/AppStateProvider';
import type { Settings, ThemeSetting, Vibration } from '../state/reducer';
import { useTheme } from '../theme';

const SWITCHES: { setting: 'showMistakes' | 'highlightMatches'; title: string; detail: string }[] = [
  {
    setting: 'showMistakes',
    title: 'Show mistakes',
    detail: 'Mark a wrong digit as soon as you enter it. The daily puzzle always does.',
  },
  {
    setting: 'highlightMatches',
    title: 'Highlight matching digits',
    detail: 'Select a digit to see everywhere else it appears.',
  },
];

/** In a browser, a switch that is on has its own thumb color, which is green unless it's set. */
const WEB_SWITCH = Platform.OS === 'web' ? { activeThumbColor: '#FFFFFF' } : {};

const THEME_CHOICES: { value: ThemeSetting; name: string; icon: 'sun' | 'smartphone' | 'moon' }[] = [
  { value: 'light', name: 'Light', icon: 'sun' },
  { value: 'system', name: 'System', icon: 'smartphone' },
  { value: 'dark', name: 'Dark', icon: 'moon' },
];

const VIBRATION_NAMES = ['Off', 'Light', 'Medium', 'Strong'];

export default function SettingsScreen() {
  const theme = useTheme();
  const { state, dispatch } = useAppState();
  const { settings } = state;
  const [confirming, setConfirming] = useState(false);

  const change = (changed: Partial<Settings>) => dispatch({ type: 'changeSettings', settings: changed });

  const changeVibration = (value: number) => {
    const vibration = Math.round(value) as Vibration;
    if (vibration === settings.vibration) return;
    change({ vibration });
    vibrateTap(vibration);
  };

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={[styles.group, { backgroundColor: theme.surface }]}>
        <View style={[styles.theme, { borderBottomColor: theme.line }]}>
          <Text style={[styles.title, { color: theme.ink }]}>Theme</Text>
          <View accessibilityRole="radiogroup" style={[styles.choices, { backgroundColor: theme.pressed }]}>
            {THEME_CHOICES.map(({ value, name, icon }) => {
              const chosen = value === settings.theme;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="radio"
                  accessibilityLabel={name}
                  accessibilityState={{ checked: chosen }}
                  onPress={() => change({ theme: value })}
                  style={[styles.choice, chosen && { backgroundColor: theme.ink }]}>
                  <Feather name={icon} size={16} color={chosen ? theme.background : theme.muted} />
                  <Text
                    maxFontSizeMultiplier={1.3}
                    style={[styles.choiceName, { color: chosen ? theme.background : theme.ink }]}>
                    {name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        {SWITCHES.map(({ setting, title, detail }) => (
          <View key={setting} style={[styles.row, { borderBottomColor: theme.line }]}>
            <View style={styles.text}>
              <Text style={[styles.title, { color: theme.ink }]}>{title}</Text>
              <Text style={[styles.detail, { color: theme.muted }]}>{detail}</Text>
            </View>
            <Switch
              accessibilityLabel={title}
              value={settings[setting]}
              onValueChange={(value) => change({ [setting]: value })}
              trackColor={{ true: theme.accent, false: theme.line }}
              thumbColor="#FFFFFF"
              {...WEB_SWITCH}
            />
          </View>
        ))}
        <View style={styles.slider}>
          <View style={styles.sliderTitle}>
            <Text style={[styles.title, { color: theme.ink }]}>Vibration</Text>
            <Text style={[styles.title, { color: theme.muted }]}>{VIBRATION_NAMES[settings.vibration]}</Text>
          </View>
          <Slider
            accessibilityLabel="Vibration strength"
            accessibilityUnits={VIBRATION_NAMES[settings.vibration]}
            minimumValue={0}
            maximumValue={VIBRATION_NAMES.length - 1}
            step={1}
            value={settings.vibration}
            onValueChange={changeVibration}
            minimumTrackTintColor={theme.accent}
            maximumTrackTintColor={theme.line}
            thumbTintColor={theme.accent}
            style={styles.track}
          />
          <View style={styles.sliderTitle}>
            {VIBRATION_NAMES.map((name) => (
              <Text key={name} style={[styles.detail, { color: theme.muted }]}>
                {name}
              </Text>
            ))}
          </View>
        </View>
      </View>
      <Button kind="plain" label="Reset statistics" onPress={() => setConfirming(true)} />

      <Dialog
        visible={confirming}
        title="Reset statistics?"
        message="This clears your solved counts and best times. Your daily medals stay. You can't undo it."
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
  content: { padding: 20, gap: 16, width: '100%', maxWidth: 560, alignSelf: 'center' },
  group: { borderRadius: 24, paddingHorizontal: 20 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  theme: { paddingVertical: 16, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  choices: { flexDirection: 'row', borderRadius: 24, padding: 4 },
  choice: {
    flex: 1,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 20,
  },
  choiceName: { fontSize: 15, fontWeight: '600' },
  text: { flex: 1 },
  title: { fontSize: 17, fontWeight: '600' },
  detail: { fontSize: 14, lineHeight: 20, marginTop: 2 },
  slider: { paddingVertical: 16 },
  sliderTitle: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: 40, marginTop: 4 },
});
