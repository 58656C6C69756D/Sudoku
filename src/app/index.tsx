import Feather from '@expo/vector-icons/Feather';
import { router, useIsFocused } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Day } from '../components/Day';
import { Dialog } from '../components/Dialog';
import { Embers } from '../components/Embers';
import { Flame } from '../components/Flame';
import { GameTile } from '../components/GameTile';
import { IconButton } from '../components/IconButton';
import { LevelPicture } from '../components/LevelPicture';
import { useLevelLooks } from '../components/levels';
import { countDays, describeSolve, DIFFICULTY_NAMES, formatTime, nameGame } from '../format';
import { addDays, streakDays } from '../game/daily';
import { useAppState } from '../state/AppStateProvider';
import { classicGames, Game, GameId, isInProgress, resultsToShow } from '../state/reducer';
import { useTheme } from '../theme';

export default function HomeScreen() {
  const theme = useTheme();
  const { state, dispatch } = useAppState();
  const games = classicGames(state);
  /** The game to ask about. It stays after the answer, so that the dialog keeps its text while it fades out. */
  const [removing, setRemoving] = useState<{ id: GameId; game: Game } | null>(null);
  const [asking, setAsking] = useState(false);

  const askToRemove = (id: GameId, game: Game) => {
    setRemoving({ id, game });
    setAsking(true);
  };

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text accessibilityRole="header" style={[styles.title, { color: theme.ink }]}>
            Sudoku
          </Text>
          <View style={styles.icons}>
            <IconButton icon="bar-chart-2" label="Statistics" onPress={() => router.push('/statistics')} />
            <IconButton icon="sliders" label="Settings" onPress={() => router.push('/settings')} />
          </View>
        </View>

        <DailyCard />
        <PlayCard />

        {games.length ? (
          <>
            <Text accessibilityRole="header" style={[styles.continue, { color: theme.ink }]}>
              Continue
            </Text>
            <View style={styles.tiles}>
              {games.map(([id, game]) => (
                <GameTile
                  key={id}
                  game={game}
                  label="Continue"
                  onPress={() => router.push(`/game?id=${id}`)}
                  onRemove={() => askToRemove(id, game)}
                />
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>

      <Dialog
        visible={asking}
        title="Remove this game?"
        message={
          removing
            ? `${nameGame(removing.game)}, ${formatTime(removing.game.seconds)} played. You can't undo it.`
            : undefined
        }
        onClose={() => setAsking(false)}>
        <Button
          label="Remove"
          onPress={() => {
            if (removing) dispatch({ type: 'removeClassic', id: removing.id });
            setAsking(false);
          }}
        />
        <Button kind="plain" label="Keep it" onPress={() => setAsking(false)} />
      </Dialog>
    </SafeAreaView>
  );
}

function PlayCard() {
  const look = useLevelLooks().hard;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push('/levels')}
      style={({ pressed }) => [styles.card, { backgroundColor: look.background, opacity: pressed ? 0.85 : 1 }]}>
      <View style={styles.cardText}>
        <Text style={[styles.playTitle, { color: look.text }]}>Play</Text>
        <Text style={[styles.detail, { color: look.detail }]}>Choose a level</Text>
      </View>
      <View style={styles.picture}>
        <LevelPicture difficulty="hard" />
      </View>
    </Pressable>
  );
}

function DailyCard() {
  const theme = useTheme();
  const focused = useIsFocused();
  const { state, today } = useAppState();
  const [height, setHeight] = useState(0);
  const game = state.games[today];
  const results = resultsToShow(state, today);
  const result = results[today];
  const lit = result !== undefined && result.medal !== 'failed';
  const days = streakDays(state.daily, today);
  const streak = days.length;
  const lastWeek = [-6, -5, -4, -3, -2, -1, 0].map((by) => addDays(today, by));

  let detail: string;
  if (lit) detail = `${DIFFICULTY_NAMES[result.difficulty]}. ${describeSolve(result)}`;
  else if (result) detail = 'Not solved yet. You can try again.';
  else if (isInProgress(game)) detail = `${DIFFICULTY_NAMES[game.difficulty]} in progress, ${formatTime(game.seconds)} played`;
  else if (streak) detail = `Solve it today to keep your ${streak}-day streak`;
  else detail = 'Solve it today to start a streak';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Daily puzzle. ${detail}. Streak ${countDays(streak)}.`}
      onPress={() => router.push('/daily')}
      onLayout={(event) => setHeight(event.nativeEvent.layout.height)}
      style={({ pressed }) => [styles.daily, { backgroundColor: pressed ? theme.pressed : theme.surface }]}>
      {lit && focused ? <Embers streak={streak} height={height} /> : null}
      <View style={styles.dailyTop}>
        <Flame streak={streak} lit={lit} size={52} moving={focused} />
        <View style={styles.cardText}>
          <Text style={[styles.dailyTitle, { color: theme.ink }]}>Daily puzzle</Text>
          <Text style={[styles.detail, { color: theme.muted }]}>{detail}</Text>
        </View>
        <Feather name="chevron-right" size={20} color={theme.muted} />
      </View>
      <View pointerEvents="none" style={styles.week}>
        {lastWeek.map((day) => (
          <Day key={day} day={day} today={today} result={results[day]} streak={days} />
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { flexGrow: 1, padding: 20, width: '100%', maxWidth: 560, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginRight: -10 },
  icons: { flexDirection: 'row' },
  title: { fontSize: 34, fontWeight: '700', letterSpacing: -0.8 },
  daily: { borderRadius: 24, padding: 20, marginTop: 16, marginBottom: 12, gap: 14, overflow: 'hidden' },
  dailyTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  dailyTitle: { fontSize: 20, fontWeight: '700' },
  detail: { fontSize: 14, lineHeight: 20, marginTop: 1 },
  week: { flexDirection: 'row', marginHorizontal: -6 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: 24, paddingVertical: 16, paddingHorizontal: 20 },
  cardText: { flex: 1 },
  playTitle: { fontSize: 26, fontWeight: '700' },
  picture: { width: 84, height: 84 },
  continue: { fontSize: 17, fontWeight: '700', marginTop: 18, marginBottom: 8 },
  tiles: { flexDirection: 'row', gap: 10 },
});
