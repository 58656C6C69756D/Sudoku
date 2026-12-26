import type { Medal } from '../game/daily';

export const MEDAL_NAMES: Record<Medal, string> = {
  gold: 'No hearts lost',
  silver: '1 heart lost',
  bronze: '2 or 3 hearts lost',
  iron: '4 or more hearts lost',
  failed: 'Not solved',
};
