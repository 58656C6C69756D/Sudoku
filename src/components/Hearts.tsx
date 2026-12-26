import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FlipInEasyY } from 'react-native-reanimated';

import { DailyDifficulty, HEARTS, Medal as MedalType, medalForErrors } from '../game/daily';
import { Game, heartsLeft } from '../state/reducer';
import { Heart, HEART_SIZE } from './Heart';
import { HeartLoss, MISTAKE_HIT } from './HeartDust';
import { Medal } from './Medal';

const NAMES: Record<MedalType, string> = { gold: 'Gold', silver: 'Silver', bronze: 'Bronze', iron: 'Iron' };

const MEDAL_SIZE = 32;
const MEDAL_GAP = 8;
const HEART_GAP = 3;

/** How far the middle of a heart is from the left. */
export const heartOffset = (game: Game, place: number) =>
  (game.date === null ? 0 : MEDAL_SIZE + MEDAL_GAP) + place * (HEART_SIZE + HEART_GAP) + HEART_SIZE / 2;

/** The latest move that took hearts, so that it can be shown, or null. */
export function useHeartLoss(game: Game | undefined): HeartLoss | null {
  const [seen, setSeen] = useState(game);
  const [loss, setLoss] = useState<HeartLoss | null>(null);
  if (game && seen !== game) {
    setSeen(game);
    const before = seen ? heartsLeft(seen) : 0;
    const left = heartsLeft(game);
    // A new try brings the hearts back.
    if (left > before) setLoss(null);
    if (seen && left < before) {
      const cell = game.values.findIndex((value, i) => value !== seen.values[i]);
      const kind = (game.hints ?? 0) > (seen.hints ?? 0) ? 'hint' : 'mistake';
      const hearts = Array.from({ length: before - left }, (_, i) => before - 1 - i);
      setLoss({ id: (loss?.id ?? 0) + 1, kind, cell, digit: game.values[cell], hearts });
    }
  }
  return loss;
}

/** The hearts that are left, and the lost ones as outlines. The daily puzzle also shows the medal it would earn if it were solved now. */
export function Hearts({ game }: { game: Game }) {
  const left = heartsLeft(game);
  /** Only the daily puzzle has medals, and it takes only the daily levels. */
  const medal = game.date === null ? null : medalForErrors(game.errors);
  /** A lost game has no medal, but the hearts stay in place because the dust starts from them. */
  const lost = game.status === 'failed';
  /** The medal changes when the dust reaches the heart. */
  const [shown, setShown] = useState({ medal, changes: 0 });
  useEffect(() => {
    if (shown.medal === medal) return;
    const timer = setTimeout(() => setShown({ medal, changes: shown.changes + 1 }), MISTAKE_HIT * 1000);
    return () => clearTimeout(timer);
  }, [medal, shown]);

  return (
    <View
      accessible
      accessibilityLabel={`${medal && !lost ? `${NAMES[medal]} medal so far, ` : ''}${left} of ${HEARTS} hearts left`}
      style={styles.row}>
      {shown.medal ? (
        <View style={{ opacity: lost ? 0 : 1 }}>
          <Animated.View key={shown.medal} entering={shown.changes ? FlipInEasyY.duration(450) : undefined}>
            <Medal medal={shown.medal} difficulty={game.difficulty as DailyDifficulty} size={MEDAL_SIZE} />
          </Animated.View>
        </View>
      ) : null}
      <View style={styles.hearts}>
        {Array.from({ length: HEARTS }, (_, i) => (
          <Heart key={i} full={i < left} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: MEDAL_GAP },
  hearts: { flexDirection: 'row', gap: HEART_GAP },
});
