import Svg, { Path, Rect } from 'react-native-svg';

import type { Difficulty } from '../game/puzzles';
import type { Grid } from '../game/grid';
import { useLevelLooks } from './levels';

/**
 * A small board for each level, with fewer clues filled in the harder it is. The top levels also
 * show the pattern to look for: the four corners of an X-wing, the linked rows and columns of a swordfish
 * and a long chain.
 */
const CLUES: Record<Difficulty, string> = {
  normal: '010100101100010010001101000010010100101000101001010010000101100010010001101000010',
  hard: '010010000100001010001100000000010100100000001001010000000001100010100001000010010',
  expert: '000010010100000000001000100000100000010000001000001000100000000001000010010100000',
  master: '100000010000010000001000100010000000000101000000000010001000100000010000010000001',
  extreme: '000000100010000000000010000000000010100000000010000000000001000000000100000010000',
};

const PATTERNS: Partial<Record<Difficulty, { cells: number[]; lines: number[][] }>> = {
  expert: { cells: [20, 24, 56, 60], lines: [[20, 60], [24, 56]] },
  master: { cells: [10, 13, 40, 43, 64, 70], lines: [[10, 13, 40, 43, 70, 64, 10]] },
  extreme: { cells: [9, 12, 30, 33, 15, 17, 53, 50, 68, 64, 46], lines: [[46, 9, 12, 30, 33, 15, 17, 53, 50, 68, 64]] },
};
const STEP = 10;
const center = (cell: number) => [(cell % 9) * STEP + 4.5, Math.floor(cell / 9) * STEP + 4.5];

type Props = {
  difficulty: Difficulty;
  /** A game's cells, to show how far it is instead of the level's own picture. */
  values?: Grid;
};

export function LevelPicture({ difficulty, values }: Props) {
  const look = useLevelLooks()[difficulty];
  const pattern = values ? undefined : PATTERNS[difficulty];
  const filled = values ? values.map(Boolean) : [...CLUES[difficulty]].map((clue) => clue === '1');
  return (
    <Svg width="100%" height="100%" viewBox="0 0 89 89" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {filled.map((isFilled, cell) => (
        <Rect
          key={cell}
          x={(cell % 9) * STEP}
          y={Math.floor(cell / 9) * STEP}
          width={9}
          height={9}
          rx={2}
          fill={pattern?.cells.includes(cell) ? look.mark : isFilled ? look.clue : look.empty}
        />
      ))}
      {pattern?.lines.map((line) => (
        <Path
          key={line.join()}
          d={`M${line.map((cell) => center(cell).join(' ')).join('L')}`}
          fill="none"
          stroke={look.mark}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}
