/** The newest release that isn't a draft or a test version. It can be read without an account while the repository is public. */
const LATEST = 'https://api.github.com/repos/58656C6C69756D/Sudoku/releases/latest';

export type Update = { version: string; url: string; size: number };

type Release = {
  tag_name: string;
  assets: { name: string; state: string; size: number; browser_download_url: string }[];
};

/** Reads a version such as 1.2.3 or v1.2.3. */
const parse = (version: string) => /^v?(\d+)\.(\d+)\.(\d+)$/.exec(version)?.slice(1).map(Number) ?? null;

function isNewer(version: number[], than: number[]) {
  const different = version.findIndex((part, i) => part !== than[i]);
  return different !== -1 && version[different] > than[different];
}

/**
 * The update that a release offers, if it's newer than the installed version.
 * A release appears some minutes before its files are built, so one without the file doesn't count yet.
 */
export function findUpdate(release: Release, installed: string, fileName: string): Update | null {
  const newest = parse(release.tag_name);
  const current = parse(installed);
  const file = release.assets.find(({ name, state }) => name === fileName && state === 'uploaded');
  if (!newest || !current || !file || !isNewer(newest, current)) return null;
  return { version: newest.join('.'), url: file.browser_download_url, size: file.size };
}

/** Asks GitHub for an update. Fails without internet. */
export async function fetchUpdate(installed: string, fileName: string): Promise<Update | null> {
  const response = await fetch(LATEST, { headers: { Accept: 'application/vnd.github+json' } });
  if (!response.ok) throw new Error(`GitHub answered with ${response.status}`);
  return findUpdate((await response.json()) as Release, installed, fileName);
}
