import { useMemo } from 'react';
import { SvgXml } from 'react-native-svg';

import type { DailyDifficulty, Medal as MedalType } from '../game/daily';
import { useLevelLooks } from './levels';
import { medalSvg } from './medalSvg';

type Props = { medal: MedalType; difficulty: DailyDifficulty; size: number; ribbon?: boolean };

export function Medal({ medal, difficulty, size, ribbon = false }: Props) {
  const looks = useLevelLooks();
  // Master's own color is nearly black, so its ribbon is red.
  const color = difficulty === 'master' ? '#D2394F' : looks[difficulty].background;
  const ribbonColor = ribbon ? color : undefined;
  const xml = useMemo(() => medalSvg(medal, difficulty, ribbonColor), [medal, difficulty, ribbonColor]);
  const height = ribbon && medal !== 'failed' ? (size * 82) / 64 : size;
  return (
    <SvgXml
      xml={xml}
      width={size}
      height={height}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}
