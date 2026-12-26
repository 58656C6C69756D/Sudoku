import { addDays, currentStreak, DailyDifficulty, DateKey, Medal } from '../game/daily';
import { AppState, isInProgress, resultsToShow, ThemeSetting } from '../state/reducer';
import type { ColorName } from '../theme';

/** All that the home screen widget shows. */
export type WidgetData = {
  streak: number;
  /** Whether today's puzzle is solved. */
  lit: boolean;
  status: string;
  week: { day: DateKey; medal: Medal | null; difficulty: DailyDifficulty | null }[];
  theme: ThemeSetting;
  color: ColorName;
};

export function widgetData(state: AppState, today: DateKey): WidgetData {
  const results = resultsToShow(state, today);
  const result = results[today];
  const lit = result !== undefined && result.medal !== 'failed';
  let status = "Play today's puzzle";
  if (lit) status = 'Solved today';
  else if (result) status = 'Try again today';
  else if (isInProgress(state.games[today])) status = "Continue today's puzzle";

  const week = [-6, -5, -4, -3, -2, -1, 0].map((days) => {
    const day = addDays(today, days);
    return { day, medal: results[day]?.medal ?? null, difficulty: results[day]?.difficulty ?? null };
  });
  return { streak: currentStreak(state.daily, today), lit, status, week, theme: state.settings.theme, color: state.settings.color };
}
