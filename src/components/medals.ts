import type { Medal } from '../game/daily';

export const MEDAL_NAMES: Record<Medal, string> = {
  gold: '3 hearts left',
  silver: '2 hearts left',
  bronze: '1 heart left',
  iron: 'Solved after a retry',
  failed: 'Not solved',
};
