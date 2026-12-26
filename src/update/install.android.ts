import { Directory, File, Paths } from 'expo-file-system';
import { startActivityAsync } from 'expo-intent-launcher';

import type { Update } from './release';

const FLAG_GRANT_READ_URI_PERMISSION = 1;

const downloads = () => new Directory(Paths.cache, 'updates');

/**
 * Downloads an update and opens Android's installer, which asks the person to confirm.
 * A finished download is kept, because Android may first send them to the settings to allow installs from this app.
 */
export async function installUpdate(
  { version, url, size }: Update,
  onProgress: (done: number) => void,
  signal: AbortSignal,
): Promise<void> {
  const file = new File(downloads(), `sudoku-${version}.apk`);
  if (!file.exists || file.size !== size) {
    clearDownloads();
    downloads().create();
    await File.downloadFileAsync(url, file, {
      onProgress: ({ bytesWritten }) => onProgress(Math.min(1, bytesWritten / size)),
      signal,
    });
    if (file.size !== size) throw new Error('The download is incomplete');
  }
  if (signal.aborted) return;
  await startActivityAsync('android.intent.action.VIEW', {
    data: file.contentUri,
    type: 'application/vnd.android.package-archive',
    flags: FLAG_GRANT_READ_URI_PERMISSION,
  });
}

/** Frees the space of a downloaded update. */
export function clearDownloads(): void {
  const folder = downloads();
  if (folder.exists) folder.delete();
}
