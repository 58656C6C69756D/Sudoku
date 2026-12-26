import {
  addDays,
  bestStreak,
  currentStreak,
  DAILY_DIFFICULTIES,
  DailyResults,
  generateDailyPuzzle,
  Medal,
  toDateKey,
} from '../game/daily';

const results = (days: Record<string, Medal>): DailyResults =>
  Object.fromEntries(
    Object.entries(days).map(([day, medal]) => [day, { medal, errors: 0, seconds: 60, tries: 1, onTime: medal !== 'failed', difficulty: 'hard' }]),
  );

test.each(DAILY_DIFFICULTIES)('a day always has the same %s puzzle, and the next day has another', async (level) => {
  const first = await generateDailyPuzzle('2026-12-28', level);
  expect(await generateDailyPuzzle('2026-12-28', level)).toEqual(first);
  expect((await generateDailyPuzzle('2026-12-29', level)).solution).not.toEqual(first.solution);
});

test('counts days across months, years and leap days', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  expect(addDays('2028-03-01', -1)).toBe('2028-02-29');
  expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
});

test('a streak counts solved days in a row, and waits for today even after a failed try', () => {
  const days = results({
    '2026-12-20': 'gold',
    '2026-12-21': 'gold',
    '2026-12-22': 'silver',
    '2026-12-23': 'failed',
    '2026-12-24': 'bronze',
    '2026-12-25': 'gold',
  });
  expect(currentStreak(days, '2026-12-26')).toBe(2);
  expect(currentStreak(days, '2026-12-27')).toBe(0);
  expect(currentStreak({ ...days, ...results({ '2026-12-26': 'failed' }) }, '2026-12-26')).toBe(2);
  expect(currentStreak({ ...days, ...results({ '2026-12-26': 'gold' }) }, '2026-12-26')).toBe(3);
  expect(bestStreak(days)).toBe(3);
  expect(bestStreak({})).toBe(0);
});

test('puzzles solved after their day do not join the streak', () => {
  const days = results({ '2026-12-24': 'gold', '2026-12-25': 'gold', '2026-12-26': 'gold' });
  days['2026-12-25'].onTime = false;
  expect(currentStreak(days, '2026-12-26')).toBe(1);
  expect(bestStreak(days)).toBe(1);
});
