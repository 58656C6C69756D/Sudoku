import { findUpdate } from '../update/release';

const release = (tag: string, ...files: [name: string, state?: string][]) => ({
  tag_name: tag,
  assets: files.map(([name, state = 'uploaded']) => ({ name, state, size: 5, browser_download_url: `https://example.com/${name}` })),
});

test('offers only a newer version', () => {
  const offered = (tag: string, installed: string) =>
    findUpdate(release(tag, ['sudoku.apk']), installed, 'sudoku.apk')?.version ?? null;
  expect(offered('v0.5.0', '0.4.0')).toBe('0.5.0');
  expect(offered('0.10.0', '0.9.3')).toBe('0.10.0');
  expect(offered('v1.0.0', '0.9.3')).toBe('1.0.0');
  expect(offered('v0.4.0', '0.4.0')).toBeNull();
  expect(offered('v0.4.9', '0.5.0')).toBeNull();
  expect(offered('v0.9.9', '1.0.0')).toBeNull();
  expect(offered('test', '0.4.0')).toBeNull();
  expect(offered('v0.5.0', '')).toBeNull();
});

test("waits until this phone's file is in the release", () => {
  const apkOnly = release('v0.5.0', ['sudoku.apk'], ['sudoku.ipa', 'starter']);
  expect(findUpdate(apkOnly, '0.4.0', 'sudoku.apk')).toEqual({
    version: '0.5.0',
    url: 'https://example.com/sudoku.apk',
    size: 5,
  });
  expect(findUpdate(apkOnly, '0.4.0', 'sudoku.ipa')).toBeNull();
  expect(findUpdate(release('v0.5.0'), '0.4.0', 'sudoku.apk')).toBeNull();
});
