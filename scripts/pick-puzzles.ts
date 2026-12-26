/**
 * Picks the app's puzzles from the Sudoku Exchange puzzle bank and writes them to src/game/bank.
 * Each level is one long text with 81 digits for each puzzle, because the app loads that much faster than a list.
 * The bank is in the public domain, and each of its puzzles has one solution and a difficulty rating:
 * https://github.com/grantm/sudoku-exchange-puzzle-bank
 *
 * Download its four text files into a folder, then run:
 *
 *   npx tsx scripts/pick-puzzles.ts path/to/that/folder
 *
 * Changing what's picked also changes the daily puzzles that nobody has started yet.
 */
import { readFileSync, writeFileSync } from 'fs';
import { join } from 'path';

import type { Difficulty } from '../src/game/puzzles';

/** For each level. */
const COUNT = 10_000;

type Rule = { file: string; ratings: [from: number, to: number]; minClues: number };

/** The ratings of each level. The bank's easiest puzzles are left out. Normal starts with more digits, so it goes faster. */
const RULES: Record<Difficulty, Rule> = {
  normal: { file: 'medium', ratings: [1.5, 2.3], minClues: 30 },
  hard: { file: 'hard', ratings: [2.5, 3.0], minClues: 26 },
  expert: { file: 'hard', ratings: [3.2, 3.8], minClues: 24 },
  master: { file: 'hard', ratings: [4.0, 4.8], minClues: 24 },
  extreme: { file: 'diabolical', ratings: [5.0, 10], minClues: 22 },
};

const folder = process.argv[2];
if (!folder) throw new Error('Give the folder with the text files of the puzzle bank');

for (const [difficulty, { file, ratings, minClues }] of Object.entries(RULES)) {
  // The files are sorted by a hash, so the first ones that fit are a random pick.
  const picked = readFileSync(join(folder, `${file}.txt`), 'utf8')
    .trim()
    .split('\n')
    .map((line) => line.split(/\s+/))
    .filter(([, puzzle, rating]) => Number(rating) >= ratings[0] && Number(rating) <= ratings[1])
    .filter(([, puzzle]) => puzzle.replaceAll('0', '').length >= minClues)
    .slice(0, COUNT)
    .map(([, puzzle]) => puzzle);
  if (picked.length < COUNT) throw new Error(`Only ${picked.length} puzzles fit ${difficulty}`);
  writeFileSync(`src/game/bank/${difficulty}.json`, `${JSON.stringify(picked.join(''))}\n`);
  console.log(`Picked ${picked.length} puzzles for ${difficulty}`);
}
