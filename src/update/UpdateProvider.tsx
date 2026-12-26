import Constants from 'expo-constants';
import { createContext, PropsWithChildren, use, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { clearDownloads } from './install';
import { fetchUpdate, Update } from './release';

export const INSTALLED_VERSION = Constants.expoConfig?.version ?? '';

/** The file in a release for this phone. The web version and development builds don't update this way. */
const FILE_NAME = __DEV__ ? undefined : Platform.select({ android: 'sudoku.apk', ios: 'sudoku.ipa' });

type Context = {
  update: Update | null;
  /** Whether to mention the update. It's asked again after the next check. */
  asking: boolean;
  later: () => void;
};

const UpdateContext = createContext<Context>({ update: null, asking: false, later: () => {} });

export const useUpdate = () => use(UpdateContext);

/** Looks for a new version whenever the app starts or comes back from the background. */
export function UpdateProvider({ children }: PropsWithChildren) {
  const [update, setUpdate] = useState<Update | null>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    const fileName = FILE_NAME;
    if (!fileName) return;
    const check = async () => {
      try {
        const found = await fetchUpdate(INSTALLED_VERSION, fileName);
        setUpdate(found);
        setAsking(found !== null);
        if (!found) clearDownloads();
      } catch {
        // Most likely there's no internet. The next check tries again.
      }
    };
    check();

    let away = false;
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'background') away = true;
      if (status !== 'active' || !away) return;
      away = false;
      check();
    });
    return () => subscription.remove();
  }, []);

  return <UpdateContext value={{ update, asking, later: () => setAsking(false) }}>{children}</UpdateContext>;
}
