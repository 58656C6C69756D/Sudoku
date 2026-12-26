import { PropsWithChildren, ReactNode } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../theme';

type Props = PropsWithChildren<{
  visible: boolean;
  title: string;
  message?: string;
  picture?: ReactNode;
  /** Called for Android's back button. */
  onClose: () => void;
}>;

export function Dialog({ visible, title, message, picture, onClose, children }: Props) {
  const theme = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.scrim, { backgroundColor: theme.scrim }]}>
        <View accessibilityViewIsModal style={[styles.card, { backgroundColor: theme.dark ? theme.surface : theme.background }]}>
          {picture ? <View style={styles.picture}>{picture}</View> : null}
          <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
            {title}
          </Text>
          {message ? <Text style={[styles.message, { color: theme.muted }]}>{message}</Text> : null}
          <View style={styles.actions}>{children}</View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 380, borderRadius: 28, padding: 24 },
  picture: { alignItems: 'center', marginTop: 8, marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '700', textAlign: 'center' },
  message: { fontSize: 16, lineHeight: 23, marginTop: 8, textAlign: 'center' },
  actions: { marginTop: 20, gap: 4 },
});
