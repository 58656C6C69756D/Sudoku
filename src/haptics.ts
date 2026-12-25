import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const available = Platform.OS !== 'web';

export function buzzSuccess() {
  if (available) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

export function buzzTap() {
  if (available) Haptics.selectionAsync().catch(() => {});
}
