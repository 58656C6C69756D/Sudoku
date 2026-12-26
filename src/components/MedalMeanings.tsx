import { StyleSheet, Text, View } from 'react-native';

import { DailyDifficulty, HEARTS, Medal as MedalType, MEDALS } from '../game/daily';
import { useTheme } from '../theme';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { Heart } from './Heart';
import { Medal } from './Medal';
import { MEDAL_NAMES } from './medals';

/** The hearts that are left for each medal. The others can't be told by hearts, so they have words. */
const HEARTS_LEFT: Partial<Record<MedalType, number>> = { gold: 3, silver: 2, bronze: 1 };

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
        {MEDALS.map((medal) => {
          const left = HEARTS_LEFT[medal];
          return (
            <View key={medal} accessible accessibilityLabel={MEDAL_NAMES[medal]} style={styles.row}>
              <Medal medal={medal} difficulty={difficulty} size={40} />
              {left === undefined ? (
                <Text style={[styles.meaning, { color: theme.ink }]}>{MEDAL_NAMES[medal]}</Text>
              ) : (
                <View style={styles.hearts}>
                  {Array.from({ length: HEARTS }, (_, i) => (
                    <Heart key={i} full={i < left} />
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </View>
      <Button label="Done" onPress={onClose} />
    </Dialog>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12, marginBottom: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  hearts: { flexDirection: 'row', gap: 4 },
  meaning: { flex: 1, fontSize: 17 },
});
