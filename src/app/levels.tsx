import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { GameTile } from '../components/GameTile';
import { LevelPicture } from '../components/LevelPicture';
import { LEVEL_DETAILS, useLevelLooks } from '../components/levels';
import { DIFFICULTY_NAMES, formatTime } from '../format';
import { DIFFICULTIES, Difficulty, generatePuzzle } from '../game/generator';
import { useAppState } from '../state/AppStateProvider';
import { classicGames, DifficultyStats, GameId, MAX_CLASSIC_GAMES } from '../state/reducer';

function describeStats({ solved, bestSeconds }: DifficultyStats): string {
  if (bestSeconds === null) return solved ? `${solved} solved` : 'Not solved yet';
  return `${solved} solved, best ${formatTime(bestSeconds)}`;
}

const newGameId = (): GameId => `game-${Date.now()}`;

const GAP = 10;
/** The header and the space around the cards. */
const REST_OF_SCREEN = 88;

/** Where a normal game starts. */
export default function LevelsScreen() {
  const looks = useLevelLooks();
  const insets = useSafeAreaInsets();
  const { state, dispatch } = useAppState();
  const window = useWindowDimensions();
  /** The cards share the space there is, so that they fit on the screen. */
  const space = window.height - insets.top - insets.bottom - REST_OF_SCREEN - GAP * (DIFFICULTIES.length - 1);
  const cardHeight = Math.max(84, Math.min(150, space / DIFFICULTIES.length));
  const pictureSize = Math.min(110, cardHeight - 24);
  const [creating, setCreating] = useState<Difficulty | null>(null);
  const games = classicGames(state);
  /** The level to start once the player has chosen which game makes room for it. */
  const [replacing, setReplacing] = useState<Difficulty | null>(null);

  const start = async (difficulty: Difficulty, replaces?: GameId) => {
    setReplacing(null);
    setCreating(difficulty);
    const puzzle = await generatePuzzle(difficulty);
    const id = newGameId();
    dispatch({ type: 'startClassic', id, difficulty, puzzle, replaces });
    router.replace(`/game?id=${id}`);
  };

  return (
    <ScrollView
      alwaysBounceVertical={false}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 16 }]}>
      {DIFFICULTIES.map((difficulty) => {
        const look = looks[difficulty];
        return (
          <Pressable
            key={difficulty}
            accessibilityRole="button"
            disabled={creating !== null}
            onPress={() => (games.length >= MAX_CLASSIC_GAMES ? setReplacing(difficulty) : start(difficulty))}
            style={({ pressed }) => [
              styles.card,
              {
                height: cardHeight,
                backgroundColor: look.background,
                opacity: creating && creating !== difficulty ? 0.4 : pressed ? 0.85 : 1,
              },
            ]}>
            <View style={styles.text}>
              <Text style={[styles.name, { color: look.text }]}>{DIFFICULTY_NAMES[difficulty]}</Text>
              <Text style={[styles.detail, { color: look.detail }]}>{LEVEL_DETAILS[difficulty]}</Text>
              <Text style={[styles.detail, { color: look.detail }]}>{describeStats(state.stats[difficulty])}</Text>
            </View>
            <View style={[styles.picture, { width: pictureSize, height: pictureSize }]}>
              {creating === difficulty ? (
                <ActivityIndicator size="large" color={look.text} />
              ) : (
                <LevelPicture difficulty={difficulty} />
              )}
            </View>
          </Pressable>
        );
      })}

      <Dialog
        visible={replacing !== null}
        title="Which game should go?"
        message={`You can keep ${MAX_CLASSIC_GAMES} games. Choose one to replace with the new game.`}
        onClose={() => setReplacing(null)}>
        <View style={styles.tiles}>
          {games.map(([id, game]) => (
            <GameTile key={id} game={game} label="Replace" onPress={() => replacing && start(replacing, id)} />
          ))}
        </View>
        <Button kind="plain" label="Keep them all" onPress={() => setReplacing(null)} />
      </Dialog>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: GAP,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 24,
    paddingLeft: 20,
    paddingRight: 14,
  },
  tiles: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  text: { flex: 1 },
  name: { fontSize: 22, fontWeight: '700' },
  detail: { fontSize: 14, lineHeight: 19 },
  picture: { justifyContent: 'center' },
});
