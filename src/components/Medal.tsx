import { useMemo } from 'react';
import { SvgXml } from 'react-native-svg';

import type { DailyDifficulty, Medal as MedalType } from '../game/daily';
import { medalSvg } from './medalSvg';

type Props = { medal: MedalType; difficulty: DailyDifficulty; size: number; ribbon?: boolean };

export function Medal({ medal, difficulty, size, ribbon = false }: Props) {
  const xml = useMemo(() => medalSvg(medal, difficulty, ribbon), [medal, difficulty, ribbon]);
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
