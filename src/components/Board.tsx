import { PixelRatio, StyleSheet, Text, View } from 'react-native';

import { findConflicts, PEERS } from '../game/grid';
import type { Game } from '../state/reducer';
import { useTheme } from '../theme';
import { Cell, Highlight } from './Cell';

const THICK = 2;
const THIN = 1;
/** Four thick lines and six thin ones, in each direction. */
const LINES = 4 * THICK + 6 * THIN;

type Props = {
  game: Game;
  showMistakes: boolean;
  highlightMatches: boolean;
  maxSize: number;
  paused: boolean;
  onSelect: (cell: number) => void;
};

const THREE = [0, 1, 2];

export function Board({ game, showMistakes, highlightMatches, maxSize, paused, onSelect }: Props) {
  const theme = useTheme();
  const { values, notes, puzzle, solution, selected } = game;
  const cellSize = PixelRatio.roundToNearestPixel(Math.floor(maxSize - LINES) / 9 - 0.25);
  const boxSize = cellSize * 3 + THIN * 2;

  const conflicts = findConflicts(values);
  const matchDigit = selected !== null && highlightMatches ? values[selected] : 0;
  const related = new Set(selected === null ? [] : PEERS[selected]);

  const highlightOf = (cell: number): Highlight => {
    if (cell === selected) return 'selected';
    if (matchDigit && values[cell] === matchDigit) return 'match';
    return related.has(cell) ? 'related' : 'none';
  };
  const isWrong = (cell: number) =>
    !puzzle[cell] &&
    values[cell] !== 0 &&
    (conflicts.has(cell) || (showMistakes && values[cell] !== solution[cell]));

  return (
    <View style={[styles.board, { backgroundColor: theme.boardLine, padding: THICK, gap: THICK }]}>
      {THREE.map((boxRow) => (
        <View key={boxRow} style={{ flexDirection: 'row', gap: THICK }}>
          {THREE.map((boxCol) => (
            <View
              key={boxCol}
              style={{ width: boxSize, height: boxSize, gap: THIN, backgroundColor: theme.line }}>
              {THREE.map((row) => (
                <View key={row} style={{ flexDirection: 'row', gap: THIN }}>
                  {THREE.map((col) => {
                    const cell = (boxRow * 3 + row) * 9 + boxCol * 3 + col;
                    return (
                      <Cell
                        key={cell}
                        cell={cell}
                        size={cellSize}
                        value={values[cell]}
                        notes={notes[cell]}
                        given={puzzle[cell] !== 0}
                        wrong={isWrong(cell)}
                        highlight={highlightOf(cell)}
                        matchDigit={matchDigit}
                        theme={theme}
                        onSelect={onSelect}
                      />
                    );
                  })}
                </View>
              ))}
            </View>
          ))}
        </View>
      ))}
      {paused ? (
        <View style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: theme.background }]}>
          <Text style={[styles.pausedText, { color: theme.ink }]}>Paused</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { alignSelf: 'center', borderRadius: 8, overflow: 'hidden' },
  cover: { alignItems: 'center', justifyContent: 'center', margin: THICK },
  pausedText: { fontSize: 24, fontWeight: '700' },
});
