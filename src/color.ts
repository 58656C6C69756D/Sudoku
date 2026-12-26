export type Hex = `#${string}`;

/** Mixes two colors written as #RRGGBB. An amount of 0 gives the first one and 1 the second. */
export function mix(from: string, to: string, amount: number): Hex {
  const channel = (color: string, i: number) => parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
  const mixed = [0, 1, 2].map((i) => Math.round(channel(from, i) * (1 - amount) + channel(to, i) * amount));
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}
