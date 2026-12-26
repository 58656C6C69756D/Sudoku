import Constants from 'expo-constants';
import { createContext, PropsWithChildren, use, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { clearDownloads, installUpdate } from './install';
import { fetchUpdate, Update } from './release';

export const INSTALLED_VERSION = Constants.expoConfig?.version ?? '';

/** The file in a release for this phone. The web version and development builds don't update this way. */
const FILE_NAME = __DEV__ ? undefined : Platform.select({ android: 'sudoku.apk', ios: 'sudoku.ipa' });

/** Only Android lets an app install its own update. */
export const CAN_INSTALL = Platform.OS === 'android';

type Context = {
  update: Update | null;
  /** Whether to mention the update. After `later`, it's mentioned again after the next check. */
  asking: boolean;
  later: () => void;
  /** How much of the update is downloaded, from 0 to 1, or null when nothing is being downloaded. */
  progress: number | null;
  failed: boolean;
  install: () => void;
  /** Stops a download, or forgets that it failed. */
  cancel: () => void;
};

const nothing = () => {};
const UpdateContext = createContext<Context>({
  update: null,
  asking: false,
  later: nothing,
  progress: null,
  failed: false,
  install: nothing,
  cancel: nothing,
});

export const useUpdate = () => use(UpdateContext);

/** Looks for a new version whenever the app starts or comes back from the background, and installs it on request. */
export function UpdateProvider({ children }: PropsWithChildren) {
  const [update, setUpdate] = useState<Update | null>(null);
  const [asking, setAsking] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const download = useRef<AbortController | null>(null);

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

  const install = async () => {
    if (!update || download.current) return;
    const controller = new AbortController();
    download.current = controller;
    setFailed(false);
    setProgress(0);
    try {
      await installUpdate(update, setProgress, controller.signal);
    } catch {
      setFailed(!controller.signal.aborted);
    }
    download.current = null;
    setProgress(null);
  };

  const cancel = () => {
    download.current?.abort();
    setFailed(false);
  };

  return (
    <UpdateContext value={{ update, asking, later: () => setAsking(false), progress, failed, install, cancel }}>
      {children}
    </UpdateContext>
  );
}
