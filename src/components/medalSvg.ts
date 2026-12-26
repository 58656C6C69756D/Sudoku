import type { DailyDifficulty, Medal } from '../game/daily';

/**
 * The outline shows the level: a disc for hard, a hexagon for expert and a dark-faced burst for
 * master. The metal and the sign on it show the result: a gold star, a silver sparkle, a bronze
 * check, an iron ring, or gray and broken in two. So neither depends on seeing color.
 *
 * It's drawn as SVG text because the home screen widget can't show the app's own components.
 */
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

const polygon = (points: Point[], fill: string, extra = '') =>
  `<polygon points="${points.map((p) => p.map((n) => n.toFixed(2)).join()).join(' ')}" fill="${fill}" ${extra}/>`;

/** Every outline has a point at the top and one at the bottom, so it splits evenly there. */
const rightHalf = (points: Point[]) => points.slice(0, points.length / 2 + 1);
const leftHalf = (points: Point[]) => [...points.slice(points.length / 2), points[0]];

/** The crack in a broken medal, from top to bottom. */
const CRACK: Point[] = [[28, 18], [35, 26], [26, 37], [35, 46]];
const brokenRight = (points: Point[]) => [...rightHalf(points), ...[...CRACK].reverse()];
const brokenLeft = (points: Point[]) => [...leftHalf(points), ...CRACK];

const SHAPES: Record<DailyDifficulty, { rim: Point[]; face: Point[] }> = {
  hard: { rim: ring(60, [29]), face: ring(60, [21.5]) },
  expert: { rim: ring(6, [31]), face: ring(6, [22.5]) },
  master: { rim: ring(24, [31, 26]), face: ring(60, [20.5]) },
};

type Metal = Exclude<Medal, 'failed'>;

const METALS: Record<Metal, { rim: string; shade: string; face: string; sign: string; bright: string }> = {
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

function sign(metal: Metal, color: string): string {
  const round = 'stroke-linecap="round" stroke-linejoin="round"';
  switch (metal) {
    case 'gold':
      return polygon(ring(10, [14.5, 6.2]), color, `stroke="${color}" stroke-width="1.5" ${round}`);
    case 'silver':
      return polygon(ring(8, [15, 5]), color, `stroke="${color}" stroke-width="1.5" ${round}`);
    case 'bronze':
      return `<path d="M22.5 32.5L29 39L41.5 25.5" fill="none" stroke="${color}" stroke-width="5" ${round}/>`;
    case 'iron':
      return `<circle cx="32" cy="32" r="8.5" fill="none" stroke="${color}" stroke-width="5"/>`;
  }
}

function whole(metal: Metal, difficulty: DailyDifficulty): string {
  const { rim, face } = SHAPES[difficulty];
  const colors = METALS[metal];
  const master = difficulty === 'master';
  return [
    polygon(rim, colors.rim),
    polygon(rightHalf(rim), colors.shade),
    polygon(face, master ? MASTER_FACE : colors.face),
    sign(metal, master ? colors.bright : colors.sign),
  ].join('');
}

function broken(difficulty: DailyDifficulty): string {
  const { rim, face } = SHAPES[difficulty];
  const master = difficulty === 'master';
  const left = polygon(brokenLeft(rim), '#9A9AA4') + polygon(brokenLeft(face), master ? '#55555F' : '#B9B9C1');
  const right = polygon(brokenRight(rim), '#7C7C86') + polygon(brokenRight(face), master ? '#484851' : '#A3A3AD');
  return (
    `<g transform="rotate(-6 32 32) translate(-2 0)">${left}</g>` +
    `<g transform="rotate(6 32 32) translate(2 0)">${right}</g>`
  );
}

/** A medal in a box of 64 by 64, or 64 by 82 with a ribbon. A broken medal never has one. */
export function medalSvg(medal: Medal, difficulty: DailyDifficulty, ribbon = false): string {
  const { front, back } = RIBBONS[difficulty];
  const hasRibbon = ribbon && medal !== 'failed';
  const tails = hasRibbon
    ? `<polygon points="16,44 32,50 25,80 18.5,72 8,74" fill="${front}"/>` +
      `<polygon points="48,44 32,50 39,80 45.5,72 56,74" fill="${back}"/>`
    : '';
  const picture = medal === 'failed' ? broken(difficulty) : whole(medal, difficulty);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 ${hasRibbon ? 82 : 64}">${tails}${picture}</svg>`;
}
