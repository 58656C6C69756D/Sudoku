/**
 * Picks the app's puzzles from the Sudoku Exchange puzzle bank and writes them to src/game/bank.json.
 * For each rating there is one long text with 81 digits for each puzzle, because the app loads that much faster than a list.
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

import { isInLevel, LEVEL_RATINGS, Level, LEVELS } from '../src/game/ratings';

/** For each level, and again for all ratings above master. */
const COUNT = 10_000;

/** The digits a puzzle starts with at least. Normal starts with more, so it goes faster. */
const MIN_CLUES: Record<Level, number> = { normal: 30, hard: 26, expert: 24, master: 24 };

const folder = process.argv[2];
if (!folder) throw new Error('Give the folder with the text files of the puzzle bank');

const byRating = new Map<string, string[]>();
for (const file of ['easy', 'medium', 'hard', 'diabolical']) {
  for (const line of readFileSync(join(folder, `${file}.txt`), 'utf8').trim().split('\n')) {
    const [, puzzle, rating] = line.split(/\s+/);
    const puzzles = byRating.get(rating);
    if (puzzles) puzzles.push(puzzle);
    else byRating.set(rating, [puzzle]);
  }
}

const bank: Record<string, string> = {};

/** Takes the same number for each rating, and all of them where there are fewer. */
function pick(name: string, fits: (rating: number) => boolean, minClues: number) {
  const groups = [...byRating]
    .filter(([rating]) => fits(Number(rating)))
    .map(([rating, puzzles]) => ({ rating, puzzles: puzzles.filter((puzzle) => puzzle.replaceAll('0', '').length >= minClues) }))
    .sort((a, b) => a.puzzles.length - b.puzzles.length);
  let left = COUNT;
  groups.forEach(({ rating, puzzles }, index) => {
    // The files are sorted by a hash, so the first ones are a random pick.
    const picked = puzzles.slice(0, Math.floor(left / (groups.length - index)));
    bank[rating] = picked.join('');
    left -= picked.length;
  });
  if (left) throw new Error(`${left} puzzles too few for ${name}`);
  console.log(name, groups.map(({ rating }) => `${rating}: ${bank[rating].length / 81}`).join(', '));
}

for (const level of LEVELS) pick(level, (rating) => isInLevel(rating, level), MIN_CLUES[level]);
pick('above master', (rating) => rating > LEVEL_RATINGS.master[1], 0);

const sorted = Object.fromEntries(Object.entries(bank).sort(([a], [b]) => Number(a) - Number(b)));
writeFileSync('src/game/bank.json', `${JSON.stringify(sorted, null, 1)}\n`);
