import { useIsFocused } from 'expo-router';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { IconButton } from '../components/IconButton';
import { useAppState } from '../state/AppStateProvider';
import { useTheme } from '../theme';
import { UpdateDialog } from './UpdateDialog';
import { useUpdate } from './UpdateProvider';

/** Tells about a new version on the home screen: a dialog that installs it on Android, a banner on an iPhone. */
export function UpdateNotice() {
  const theme = useTheme();
  const focused = useIsFocused();
  const { state, dispatch } = useAppState();
  const { update, asking, later } = useUpdate();
  const { updateMessages, skippedVersion } = state.settings;
  if (!update || !updateMessages || skippedVersion === update.version) return null;

  const skip = () => dispatch({ type: 'changeSettings', settings: { skippedVersion: update.version } });
  if (Platform.OS === 'android') {
    return <UpdateDialog update={update} visible={asking && focused} onLater={later} onSkip={skip} />;
  }
  return (
    <View style={[styles.banner, { backgroundColor: theme.surface }]}>
      <Text style={[styles.text, { color: theme.ink }]}>{`Version ${update.version} is available`}</Text>
      <IconButton icon="x" label="Don't show again" onPress={skip} />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    marginTop: 16,
    paddingLeft: 20,
    paddingRight: 6,
    paddingVertical: 4,
  },
  text: { flex: 1, fontSize: 16, fontWeight: '600' },
});
