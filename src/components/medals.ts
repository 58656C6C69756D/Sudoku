import type { Medal } from '../game/daily';

export const MEDAL_NAMES: Record<Medal, string> = {
  gold: 'No mistakes',
  silver: '1 mistake',
  bronze: '2 or 3 mistakes',
  iron: '4 or more mistakes',
  failed: 'Not solved',
};
