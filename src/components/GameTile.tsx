import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DIFFICULTY_NAMES, formatRating, formatTime, nameGame } from '../format';
import type { Game } from '../state/reducer';
import { LevelPicture } from './LevelPicture';
import { useLevelLooks } from './levels';

type Props = { game: Game; label: string; onPress: () => void };

/** A saved game as a small picture of its board, in its level's colors. */
export function GameTile({ game, label, onPress }: Props) {
  const look = useLevelLooks()[game.difficulty];
  const name = DIFFICULTY_NAMES[game.difficulty];
  const left = game.values.filter((value) => !value).length;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label} ${nameGame(game)}, ${formatTime(game.seconds)} played, ${left} cells left`}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, { backgroundColor: look.background, opacity: pressed ? 0.85 : 1 }]}>
      <View style={styles.picture}>
        <LevelPicture difficulty={game.difficulty} values={game.values} />
      </View>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.name, { color: look.text }]}>
        {name}
      </Text>
      <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.time, { color: look.detail }]}>
        {game.rating === undefined ? '' : `${formatRating(game.rating)} · `}
        {formatTime(game.seconds)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, maxWidth: 160, borderRadius: 20, padding: 12 },
  picture: { width: 64, height: 64, marginBottom: 8 },
  name: { fontSize: 16, fontWeight: '700' },
  time: { fontSize: 13, lineHeight: 18, fontVariant: ['tabular-nums'] },
});
