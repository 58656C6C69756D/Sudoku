import { useState } from 'react';
import { PixelRatio, StyleSheet, Text, View } from 'react-native';

import { findConflicts, newlyCompleted, PEERS } from '../game/grid';
import type { Game } from '../state/reducer';
import { useTheme } from '../theme';
import { BoardIntro } from './BoardIntro';
import { Cell, Highlight } from './Cell';
import { Wave } from './Wave';

const THICK = 2;
const THIN = 1;
const RADIUS = 8;
/** Four thick lines and six thin ones, in each direction. */
const LINES = 4 * THICK + 6 * THIN;

type Props = {
  game: Game;
  maxSize: number;
  paused: boolean;
  /** Whether the puzzle is still appearing. */
  appearing: boolean;
  onSelect: (cell: number) => void;
};

const THREE = [0, 1, 2];

/** The sizes on a board that has to fit in a width, and where a row or column starts. */
export function layOutBoard(maxSize: number) {
  const cellSize = PixelRatio.roundToNearestPixel(Math.floor(maxSize - LINES) / 9 - 0.25);
  const boxSize = cellSize * 3 + THIN * 2;
  const offset = (index: number) =>
    THICK + Math.floor(index / 3) * (boxSize + THICK) + (index % 3) * (cellSize + THIN);
  return { cellSize, boxSize, offset, size: cellSize * 9 + LINES };
}

export function Board({ game, maxSize, paused, appearing, onSelect }: Props) {
  const theme = useTheme();
  const { values, notes, puzzle, solution, selected } = game;
  const { cellSize, boxSize, offset, size } = layOutBoard(maxSize);

  /** The latest wave, which starts when a move completes a row, column or box. */
  const [wave, setWave] = useState({ id: 0, cells: [] as number[], origin: 0 });
  const [seen, setSeen] = useState(values);
  if (seen !== values) {
    setSeen(values);
    const cells = newlyCompleted(seen, values, solution);
    if (cells.length) {
      const origin = values.findIndex((value, cell) => value !== seen[cell]);
      const solved = game.status === 'solved';
      setWave({ id: wave.id + 1, cells: solved ? values.map((_, cell) => cell) : cells, origin });
    }
  }

  const conflicts = findConflicts(values);
  const matchDigit = selected !== null ? values[selected] : 0;
  const related = new Set(selected === null ? [] : PEERS[selected]);

  const highlightOf = (cell: number): Highlight => {
    if (cell === selected) return 'selected';
    if (matchDigit && values[cell] === matchDigit) return 'match';
    return related.has(cell) ? 'related' : 'none';
  };
  const isWrong = (cell: number) =>
    !puzzle[cell] &&
    values[cell] !== 0 &&
    (conflicts.has(cell) || values[cell] !== solution[cell]);

  return (
    <View style={[styles.board, { backgroundColor: appearing ? theme.background : theme.boardLine, padding: THICK, gap: THICK }]}>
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
      {wave.id > 0 ? (
        <Wave
          key={wave.id}
          cells={wave.cells}
          origin={wave.origin}
          solved={wave.cells.length === 81}
          values={values}
          size={cellSize}
          offset={offset}
          theme={theme}
        />
      ) : null}
      {appearing ? (
        <BoardIntro
          key={game.tries}
          puzzle={puzzle}
          size={size}
          cellSize={cellSize}
          offset={offset}
          thick={THICK}
          thin={THIN}
          radius={RADIUS}
        />
      ) : null}
      {paused ? (
        <View style={[StyleSheet.absoluteFill, styles.cover, { backgroundColor: theme.background }]}>
          <Text style={[styles.pausedText, { color: theme.ink }]}>Paused</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { alignSelf: 'center', borderRadius: RADIUS, overflow: 'hidden' },
  cover: { alignItems: 'center', justifyContent: 'center', margin: THICK },
  pausedText: { fontSize: 24, fontWeight: '700' },
});
