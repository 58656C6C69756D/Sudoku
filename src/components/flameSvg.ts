type Colors = [outer: string, middle: string, core: string];

/** The flame changes color as the streak grows. The first number is the streak it starts at. */
const STAGES: [from: number, colors: Colors][] = [
  [100, ['#1C6CF2', '#4FB3FF', '#E2F6FF']],
  [30, ['#7A35E0', '#C04DF0', '#FFE0FA']],
  [7, ['#E3263B', '#FF6A2B', '#FFE27A']],
  [1, ['#FF7A1A', '#FFAE2B', '#FFF0B3']],
];
/** While today's puzzle is still to be solved, or without a streak. */
const UNLIT: Colors = ['#A5A5B0', '#C3C3CB', '#EDEDF1'];

/** A flame in a box of 64 by 72, with room in its core for a number. */
export function flameSvg(streak: number, lit: boolean): string {
  const stage = lit ? STAGES.find(([from]) => streak >= from) : undefined;
  const [outer, middle, core] = stage?.[1] ?? UNLIT;
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 72">' +
    `<path d="M34 2C37 14 57 24 57 46C57 60 46 70 32 70C18 70 7 60 7 46C7 36 12 29 17 23C18 28 20 31 24 32C23 20 26 9 34 2Z" fill="${outer}"/>` +
    `<path d="M35 18C37 27 50 33 50 48C50 59 42 66 32 66C22 66 14 59 14 48C14 42 17 38 20 34C22 38 25 40 29 40C28 31 30 23 35 18Z" fill="${middle}"/>` +
    `<circle cx="32" cy="50" r="14.5" fill="${core}"/>` +
    '</svg>'
  );
}
