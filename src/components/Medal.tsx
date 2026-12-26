import Svg, { Circle, G, Path, Polygon } from 'react-native-svg';

import type { Medal as MedalType } from '../game/daily';

/**
 * Each medal has its own outline as well as its own color, so they can be told apart
 * at calendar size and without seeing color: a burst, a hexagon, a disc and a broken disc.
 */
type Props = { medal: MedalType; size: number; ribbon?: boolean };

const C = 32;

/** Points around the middle, starting from the top. Radii are used in turn. */
function ring(count: number, radii: number[]): [number, number][] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 2 * Math.PI - Math.PI / 2;
    const radius = radii[i % radii.length];
    return [C + radius * Math.cos(angle), C + radius * Math.sin(angle)];
  });
}

const toPoints = (points: [number, number][]) => points.map((p) => p.map((n) => n.toFixed(2)).join()).join(' ');
/** The right half of a shape that is symmetrical, for the shaded side. */
const rightHalf = (points: [number, number][]) => toPoints(points.slice(0, points.length / 2 + 1));

const BURST = ring(24, [30, 26]);
const STAR = ring(10, [15, 6.4]);
const HEXAGON = ring(6, [30]);
const INNER_HEXAGON = ring(6, [22]);
const SPARKLE = ring(8, [14, 5]);

const GOLD = { base: '#F5B921', shade: '#E09F0B', face: '#FFDD75', mark: '#8A5A00', ribbon: '#2456E6', fold: '#1A3FB0' };
const SILVER = { base: '#AEB7C4', shade: '#939EAD', face: '#E3E8EF', mark: '#4C5768', ribbon: '#5C6BC0', fold: '#434F9A' };
const BRONZE = { base: '#CB8250', shade: '#B26A39', face: '#EDB88F', mark: '#6B3413', ribbon: '#B4504E', fold: '#8E3937' };

function Ribbon({ color, fold }: { color: string; fold: string }) {
  return (
    <G>
      <Polygon points="16,44 32,50 25,80 18.5,72 8,74" fill={color} />
      <Polygon points="48,44 32,50 39,80 45.5,72 56,74" fill={fold} />
    </G>
  );
}

function Face({ medal }: { medal: MedalType }) {
  switch (medal) {
    case 'gold':
      return (
        <G>
          <Polygon points={toPoints(BURST)} fill={GOLD.base} stroke={GOLD.base} strokeWidth={2} strokeLinejoin="round" />
          <Polygon points={rightHalf(BURST)} fill={GOLD.shade} />
          <Circle cx={C} cy={C} r={21} fill={GOLD.face} />
          <Polygon points={toPoints(STAR)} fill={GOLD.mark} stroke={GOLD.mark} strokeWidth={2} strokeLinejoin="round" />
        </G>
      );
    case 'silver':
      return (
        <G>
          <Polygon points={toPoints(HEXAGON)} fill={SILVER.base} stroke={SILVER.base} strokeWidth={3} strokeLinejoin="round" />
          <Polygon points={rightHalf(HEXAGON)} fill={SILVER.shade} />
          <Polygon points={toPoints(INNER_HEXAGON)} fill={SILVER.face} stroke={SILVER.face} strokeWidth={2} strokeLinejoin="round" />
          <Polygon points={toPoints(SPARKLE)} fill={SILVER.mark} stroke={SILVER.mark} strokeWidth={1.5} strokeLinejoin="round" />
        </G>
      );
    case 'bronze':
      return (
        <G>
          <Circle cx={C} cy={C} r={28} fill={BRONZE.base} />
          <Path d="M32 4a28 28 0 0 1 0 56z" fill={BRONZE.shade} />
          <Circle cx={C} cy={C} r={21} fill={BRONZE.face} />
          <Path d="M22.5 32.5l6.5 6.5 12.5-13.5" fill="none" stroke={BRONZE.mark} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
        </G>
      );
    case 'failed':
      return (
        <G>
          <G transform="rotate(-7 32 32) translate(-2.5 0)">
            <Path d="M33 4A28 28 0 0 0 30 60L35 47 26 37 35 26 28 16z" fill="#8E8E98" />
            <Path d="M31 12A20.5 20.5 0 0 0 28 52L30.5 48 21 37 30 26 24 16.5z" fill="#A9A9B2" />
          </G>
          <G transform="rotate(7 32 32) translate(2.5 0)">
            <Path d="M33 4A28 28 0 0 1 30 60L35 47 26 37 35 26 28 16z" fill="#73737D" />
          </G>
        </G>
      );
  }
}

const RIBBONS = { gold: GOLD, silver: SILVER, bronze: BRONZE };

export function Medal({ medal, size, ribbon = false }: Props) {
  const colors = medal === 'failed' || !ribbon ? null : RIBBONS[medal];
  const height = colors ? 82 : 64;
  return (
    <Svg width={size} height={(size * height) / 64} viewBox={`0 0 64 ${height}`} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {colors ? <Ribbon color={colors.ribbon} fold={colors.fold} /> : null}
      <Face medal={medal} />
    </Svg>
  );
}
