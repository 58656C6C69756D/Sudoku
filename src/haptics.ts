import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

import type { Vibration } from './state/reducer';

const { Light, Medium, Heavy } = Haptics.ImpactFeedbackStyle;
const STYLES = [null, Light, Medium, Heavy] as const;

function vibrate(strength: Vibration): Promise<void> | void {
  const style = STYLES[strength];
  if (style && Platform.OS !== 'web') return Haptics.impactAsync(style).catch(() => {});
}

export function vibrateTap(strength: Vibration) {
  vibrate(strength);
}

/** Two taps, for the end of a game. */
export async function vibrateEnd(strength: Vibration) {
  await vibrate(strength);
  setTimeout(() => vibrate(strength), 160);
}
