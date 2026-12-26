import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { GameTile } from '../components/GameTile';
import { LevelPicture } from '../components/LevelPicture';
import { RatingPicker } from '../components/RatingPicker';
import { LEVEL_DETAILS, useLevelLooks } from '../components/levels';
import { DIFFICULTY_NAMES, formatTime } from '../format';
import { DIFFICULTIES, Difficulty, takePuzzle } from '../game/puzzles';
import type { Level } from '../game/ratings';
import { useAppState } from '../state/AppStateProvider';
import { classicGames, DifficultyStats, GameId, MAX_CLASSIC_GAMES } from '../state/reducer';

function describeStats({ solved, bestSeconds }: DifficultyStats): string {
  if (bestSeconds === null) return solved ? `${solved} solved` : 'Not solved yet';
  return `${solved} solved, best ${formatTime(bestSeconds)}`;
}

/** A level, or the rating of a custom game. */
type Choice = Level | number;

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
  const games = classicGames(state);
  /** What to start once the player has chosen which game makes room for it. */
  const [replacing, setReplacing] = useState<Choice | null>(null);
  const [choosingRating, setChoosingRating] = useState(false);
  const [rating, setRating] = useState(state.settings.customRating);

  const close = () => {
    setReplacing(null);
    setChoosingRating(false);
  };

  const start = (choice: Choice, replaces?: GameId) => {
    close();
    const id = newGameId();
    const difficulty = typeof choice === 'number' ? 'custom' : choice;
    dispatch({ type: 'startClassic', id, difficulty, puzzle: takePuzzle(choice), replaces });
    router.replace(`/game?id=${id}`);
  };

  const choose = (choice: Choice) => (games.length >= MAX_CLASSIC_GAMES ? setReplacing(choice) : start(choice));

  const press = (difficulty: Difficulty) => (difficulty === 'custom' ? setChoosingRating(true) : choose(difficulty));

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
            onPress={() => press(difficulty)}
            style={({ pressed }) => [
              styles.card,
              {
                height: cardHeight,
                backgroundColor: look.background,
                opacity: pressed ? 0.85 : 1,
              },
            ]}>
            <View style={styles.text}>
              <Text style={[styles.name, { color: look.text }]}>{DIFFICULTY_NAMES[difficulty]}</Text>
              <Text style={[styles.detail, { color: look.detail }]}>{LEVEL_DETAILS[difficulty]}</Text>
              <Text style={[styles.detail, { color: look.detail }]}>{describeStats(state.stats[difficulty])}</Text>
            </View>
            <View style={[styles.picture, { width: pictureSize, height: pictureSize }]}>
              <LevelPicture difficulty={difficulty} />
            </View>
          </Pressable>
        );
      })}

      {/* One dialog for both questions, because an iPhone can't open a second one while the first closes. */}
      <Dialog
        visible={replacing !== null || choosingRating}
        title={replacing === null ? 'Custom' : 'Which game should go?'}
        message={
          replacing === null ? undefined : `You can keep ${MAX_CLASSIC_GAMES} games. Choose one to replace with the new game.`
        }
        onClose={close}>
        {replacing === null ? (
          <>
            <RatingPicker rating={rating} onChange={setRating} />
            <Button label="Play" onPress={() => choose(rating)} />
            <Button kind="plain" label="Cancel" onPress={close} />
          </>
        ) : (
          <>
            <View style={styles.tiles}>
              {games.map(([id, game]) => (
                <GameTile key={id} game={game} label="Replace" onPress={() => start(replacing, id)} />
              ))}
            </View>
            <Button kind="plain" label="Keep them all" onPress={close} />
          </>
        )}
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
