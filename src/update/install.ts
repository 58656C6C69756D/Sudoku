import type { Update } from './release';

/** Only Android lets an app install its own update. */
export async function installUpdate(
  _update: Update,
  _onProgress: (done: number) => void,
  _signal: AbortSignal,
): Promise<void> {}

export function clearDownloads(): void {}
