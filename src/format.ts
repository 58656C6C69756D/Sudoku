import type { Difficulty } from './game/generator';

export const DIFFICULTY_NAMES: Record<Difficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  expert: 'Expert',
  master: 'Master',
};

/** 75 becomes "1:15" and 3675 becomes "1:01:15". */
export function formatTime(totalSeconds: number): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const seconds = totalSeconds % 60;
  return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

export const countMistakes = (errors: number) =>
  errors === 0 ? 'no mistakes' : errors === 1 ? '1 mistake' : `${errors} mistakes`;

export const countDays = (days: number) => (days === 1 ? '1 day' : `${days} days`);

/** "Saturday, December 26" */
export const formatDay = (date: Date) =>
  date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

/** "December 2026" */
export const formatMonth = (date: Date) =>
  date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
