import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { DIFFICULTY_NAMES, formatTime } from '../format';
import { DIFFICULTIES, Difficulty, generatePuzzle } from '../game/generator';
import { useAppState } from '../state/AppStateProvider';
import { DifficultyStats, isInProgress } from '../state/reducer';
import { useTheme } from '../theme';

/** Which squares of each level's 3×3 picture are filled: the harder the level, the fewer. */
const PICTURES: Record<Difficulty, number[]> = {
  easy: [0, 2, 3, 4, 7, 8],
  medium: [0, 4, 5, 6],
  hard: [2, 3, 7],
  expert: [4],
};

function describeStats({ solved, bestSeconds }: DifficultyStats): string {
  if (!solved) return 'Not solved yet';
  return bestSeconds === null ? `${solved} solved` : `${solved} solved, best ${formatTime(bestSeconds)}`;
}

export default function HomeScreen() {
  const theme = useTheme();
  const [{ game, stats }, dispatch] = useAppState();
  const [creating, setCreating] = useState<Difficulty | null>(null);
  const [replacing, setReplacing] = useState<Difficulty | null>(null);

  const start = async (difficulty: Difficulty) => {
    setReplacing(null);
    setCreating(difficulty);
    const puzzle = await generatePuzzle(difficulty);
    dispatch({ type: 'start', difficulty, puzzle });
    setCreating(null);
    router.push('/game');
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
            Sudoku
          </Text>
          <Button kind="plain" label="Settings" onPress={() => router.push('/settings')} />
        </View>

        {isInProgress(game) ? (
          <Pressable
            accessibilityRole="button"
            disabled={creating !== null}
            onPress={() => router.push('/game')}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: theme.accent, opacity: pressed ? 0.8 : 1 },
            ]}>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.onAccent }]}>Continue</Text>
              <Text style={[styles.rowDetail, { color: theme.onAccent }]}>
                {`${DIFFICULTY_NAMES[game.difficulty]}, ${formatTime(game.seconds)} played, ${
                  game.values.filter((value) => !value).length
                } cells left`}
              </Text>
            </View>
          </Pressable>
        ) : null}

        <Text accessibilityRole="header" style={[styles.section, { color: theme.ink }]}>
          New game
        </Text>
        {DIFFICULTIES.map((difficulty) => (
          <Pressable
            key={difficulty}
            accessibilityRole="button"
            disabled={creating !== null}
            onPress={() => (isInProgress(game) ? setReplacing(difficulty) : start(difficulty))}
            style={({ pressed }) => [
              styles.row,
              {
                backgroundColor: pressed ? theme.match : theme.surface,
                opacity: creating && creating !== difficulty ? 0.5 : 1,
              },
            ]}>
            <View style={[styles.picture, { backgroundColor: theme.thinLine }]}>
              {Array.from({ length: 9 }, (_, i) => (
                <View
                  key={i}
                  style={[
                    styles.pictureCell,
                    { backgroundColor: PICTURES[difficulty].includes(i) ? theme.marker : theme.surface },
                  ]}
                />
              ))}
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: theme.ink }]}>{DIFFICULTY_NAMES[difficulty]}</Text>
              <Text style={[styles.rowDetail, { color: theme.muted }]}>
                {creating === difficulty ? 'Making a puzzle…' : describeStats(stats[difficulty])}
              </Text>
            </View>
            {creating === difficulty ? <ActivityIndicator color={theme.accent} /> : null}
          </Pressable>
        ))}
      </ScrollView>

      <Dialog
        visible={replacing !== null}
        title="Start a new game?"
        message="The game you're playing will be lost."
        onClose={() => setReplacing(null)}>
        <Button label="Start new game" onPress={() => replacing && start(replacing)} />
        <Button kind="plain" label="Keep playing" onPress={() => setReplacing(null)} />
      </Dialog>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: 20, gap: 10, width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -20 },
  title: { fontSize: 40, fontWeight: '800', letterSpacing: -1 },
  section: { fontSize: 18, fontWeight: '700', marginTop: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 16, borderRadius: 14 },
  rowText: { flex: 1 },
  rowTitle: { fontSize: 20, fontWeight: '700' },
  rowDetail: { fontSize: 15, marginTop: 2 },
  picture: { width: 44, height: 44, padding: 1, gap: 1, flexDirection: 'row', flexWrap: 'wrap', borderRadius: 3 },
  pictureCell: { width: 13.3, height: 13.3 },
});
