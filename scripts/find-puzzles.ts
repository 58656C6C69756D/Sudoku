/**
 * Searches for puzzles that need an advanced technique and writes them to src/game/bank.
 * The app picks its expert and master puzzles from there. Each bank takes a few minutes.
 *
 *   npx tsx scripts/find-puzzles.ts expert 200
 *   npx tsx scripts/find-puzzles.ts swordfish 80
 *   npx tsx scripts/find-puzzles.ts xy-wing 80
 *   npx tsx scripts/find-puzzles.ts xyz-wing 40
 */
import { writeFileSync } from 'fs';

import { createSolution, removeClues, RULES } from '../src/game/generator';
import { solveWithLogic } from '../src/game/solver';

const TECHNIQUES: Record<string, string> = {
  swordfish: 'swordfish',
  'xy-wing': 'XY-wing',
  'xyz-wing': 'XYZ-wing',
};

const [bank, count] = process.argv.slice(2);
const technique = TECHNIQUES[bank];
if (!(technique || bank === 'expert') || !Number(count)) throw new Error('Give a bank and a count');
const { level, minClues } = RULES[technique ? 'master' : 'expert'];

const found: string[] = [];
while (found.length < Number(count)) {
  const puzzle = removeClues(createSolution(), level, minClues, Math.random);
  if (solveWithLogic(puzzle).level !== level) continue;
  // A puzzle belongs to a technique's bank only if nothing else can take that technique's place.
  if (technique && solveWithLogic(puzzle, level, technique).solved) continue;
  found.push(puzzle.join(''));
}
writeFileSync(`src/game/bank/${bank}.json`, `${JSON.stringify(found, null, 2)}\n`);
console.log(`Found ${found.length} puzzles for ${bank}`);
