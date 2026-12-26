import type { Medal } from '../game/daily';

export const MEDAL_NAMES: Record<Medal, string> = {
  gold: 'No mistakes',
  silver: '1 mistake',
  bronze: '2 or 3 mistakes',
  failed: 'Not solved',
};
