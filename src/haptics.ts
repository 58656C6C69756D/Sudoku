import * as Haptics from 'expo-haptics';
import { Platform, Vibration as Motor } from 'react-native';

import type { Vibration } from './state/reducer';

const { Light, Medium, Heavy } = Haptics.ImpactFeedbackStyle;
const IOS_STYLES = [null, Light, Medium, Heavy] as const;

/**
 * On Android, expo-haptics runs the motor at 12 to 27% of its power, which many phones don't let you
 * feel. So there the motor runs at its normal power, for longer the stronger the setting.
 */
const ANDROID_MILLISECONDS = [0, 25, 45, 75];

export function vibrateTap(strength: Vibration) {
  const style = IOS_STYLES[strength];
  if (!style) return;
  if (Platform.OS === 'android') Motor.vibrate(ANDROID_MILLISECONDS[strength]);
  else if (Platform.OS === 'ios') Haptics.impactAsync(style).catch(() => {});
}

/** Two taps, for the end of a game. */
export function vibrateEnd(strength: Vibration) {
  vibrateTap(strength);
  if (strength) setTimeout(() => vibrateTap(strength), 220);
}
