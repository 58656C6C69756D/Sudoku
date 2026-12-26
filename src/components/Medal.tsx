import Svg, { Circle, G, Path, Polygon } from 'react-native-svg';

import type { DailyDifficulty, Medal as MedalType } from '../game/daily';

/**
 * The outline shows the level: a disc for hard, a hexagon for expert and a dark-faced burst for
 * master. The metal and the sign on it show the result: a gold star, a silver sparkle, a bronze
 * check, an iron ring, or gray and broken in two. So neither depends on seeing color.
 */
type Props = { medal: MedalType; difficulty: DailyDifficulty; size: number; ribbon?: boolean };

type Point = [x: number, y: number];

const C = 32;

/** Points around the middle, clockwise from the top. Radii are used in turn. */
function ring(count: number, radii: number[]): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 2 * Math.PI - Math.PI / 2;
    const radius = radii[i % radii.length];
    return [C + radius * Math.cos(angle), C + radius * Math.sin(angle)];
  });
}

const toText = (points: Point[]) => points.map((p) => p.map((n) => n.toFixed(2)).join()).join(' ');

/** Every outline has a point at the top and one at the bottom, so it splits evenly there. */
const rightHalf = (points: Point[]) => points.slice(0, points.length / 2 + 1);
const leftHalf = (points: Point[]) => [...points.slice(points.length / 2), points[0]];

/** The crack in a broken medal, from top to bottom. */
const CRACK: Point[] = [[28, 18], [35, 26], [26, 37], [35, 46]];
const brokenRight = (points: Point[]) => toText([...rightHalf(points), ...[...CRACK].reverse()]);
const brokenLeft = (points: Point[]) => toText([...leftHalf(points), ...CRACK]);

const SHAPES: Record<DailyDifficulty, { rim: Point[]; face: Point[] }> = {
  hard: { rim: ring(60, [29]), face: ring(60, [21.5]) },
  expert: { rim: ring(6, [31]), face: ring(6, [22.5]) },
  master: { rim: ring(24, [31, 26]), face: ring(60, [20.5]) },
};

const METALS = {
  gold: { rim: '#F5B921', shade: '#DE9C08', face: '#FFDF7E', sign: '#8A5A00', bright: '#FFCF45' },
  silver: { rim: '#AEB7C4', shade: '#929DAD', face: '#E6EAF0', sign: '#4C5768', bright: '#E3E9F2' },
  bronze: { rim: '#CB8250', shade: '#AF6737', face: '#EFBD96', sign: '#6B3413', bright: '#F0A776' },
  iron: { rim: '#6C7484', shade: '#565D6C', face: '#A9B0BD', sign: '#343A46', bright: '#A9B0BD' },
};
const MASTER_FACE = '#23242E';

const RIBBONS: Record<DailyDifficulty, { front: string; back: string }> = {
  hard: { front: '#3B74F0', back: '#2756C4' },
  expert: { front: '#8058D8', back: '#6240B0' },
  master: { front: '#D2394F', back: '#A3283B' },
};

const STAR = toText(ring(10, [14.5, 6.2]));
const SPARKLE = toText(ring(8, [15, 5]));

function Sign({ medal, color }: { medal: keyof typeof METALS; color: string }) {
  if (medal === 'bronze') {
    return (
      <Path
        d="M22.5 32.5l6.5 6.5 12.5-13.5"
        fill="none"
        stroke={color}
        strokeWidth={5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  if (medal === 'iron') return <Circle cx={C} cy={C} r={8.5} fill="none" stroke={color} strokeWidth={5} />;
  const points = medal === 'gold' ? STAR : SPARKLE;
  return <Polygon points={points} fill={color} stroke={color} strokeWidth={1.5} strokeLinejoin="round" />;
}

function Whole({ medal, difficulty }: { medal: keyof typeof METALS; difficulty: DailyDifficulty }) {
  const { rim, face } = SHAPES[difficulty];
  const metal = METALS[medal];
  const master = difficulty === 'master';
  return (
    <G>
      <Polygon points={toText(rim)} fill={metal.rim} />
      <Polygon points={toText(rightHalf(rim))} fill={metal.shade} />
      <Polygon points={toText(face)} fill={master ? MASTER_FACE : metal.face} />
      <Sign medal={medal} color={master ? metal.bright : metal.sign} />
    </G>
  );
}

function Broken({ difficulty }: { difficulty: DailyDifficulty }) {
  const { rim, face } = SHAPES[difficulty];
  const master = difficulty === 'master';
  return (
    <G>
      <G transform="rotate(-6 32 32) translate(-2 0)">
        <Polygon points={brokenLeft(rim)} fill="#9A9AA4" />
        <Polygon points={brokenLeft(face)} fill={master ? '#55555F' : '#B9B9C1'} />
      </G>
      <G transform="rotate(6 32 32) translate(2 0)">
        <Polygon points={brokenRight(rim)} fill="#7C7C86" />
        <Polygon points={brokenRight(face)} fill={master ? '#484851' : '#A3A3AD'} />
      </G>
    </G>
  );
}

export function Medal({ medal, difficulty, size, ribbon = false }: Props) {
  const colors = ribbon && medal !== 'failed' ? RIBBONS[difficulty] : null;
  const height = colors ? 82 : 64;
  return (
    <Svg
      width={size}
      height={(size * height) / 64}
      viewBox={`0 0 64 ${height}`}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      {colors ? (
        <G>
          <Polygon points="16,44 32,50 25,80 18.5,72 8,74" fill={colors.front} />
          <Polygon points="48,44 32,50 39,80 45.5,72 56,74" fill={colors.back} />
        </G>
      ) : null}
      {medal === 'failed' ? <Broken difficulty={difficulty} /> : <Whole medal={medal} difficulty={difficulty} />}
    </Svg>
  );
}
