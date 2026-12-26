import { StyleSheet, Text, View } from 'react-native';

import { DailyDifficulty, MEDALS } from '../game/daily';
import { useTheme } from '../theme';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Medal } from './Medal';
import { MEDAL_NAMES } from './medals';

type Props = {
  visible: boolean;
  /** The level whose medals are shown. */
  difficulty: DailyDifficulty;
  onClose: () => void;
};

/** What each medal of the daily puzzle means. */
export function MedalMeanings({ visible, difficulty, onClose }: Props) {
  const theme = useTheme();
  return (
    <Dialog visible={visible} title="Medals" onClose={onClose}>
      <View style={styles.list}>
        {MEDALS.map((medal) => (
          <View key={medal} style={styles.row}>
            <Medal medal={medal} difficulty={difficulty} size={40} />
            <Text style={[styles.meaning, { color: theme.ink }]}>{MEDAL_NAMES[medal]}</Text>
          </View>
        ))}
      </View>
      <Button label="Done" onPress={onClose} />
    </Dialog>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12, marginBottom: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  meaning: { flex: 1, fontSize: 17 },
});
