import { useEffect, useRef, useState } from 'react';

import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import { installUpdate } from './install';
import type { Update } from './release';
import { INSTALLED_VERSION } from './UpdateProvider';

type Props = {
  update: Update;
  visible: boolean;
  onLater: () => void;
  /** Hides this version for good. Without it, there's no button for that. */
  onSkip?: () => void;
};

/** Offers to download and install an update. Only for Android. */
export function UpdateDialog({ update, visible, onLater, onSkip }: Props) {
  /** How much is downloaded, from 0 to 1, or null when nothing is being downloaded. */
  const [done, setDone] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  const download = useRef<AbortController | null>(null);
  useEffect(() => () => download.current?.abort(), []);

  const install = async () => {
    const controller = new AbortController();
    download.current = controller;
    setFailed(false);
    setDone(0);
    try {
      await installUpdate(update, setDone, controller.signal);
    } catch {
      setFailed(!controller.signal.aborted);
    }
    if (download.current === controller) setDone(null);
  };

  const close = () => {
    download.current?.abort();
    setFailed(false);
    onLater();
  };

  const loading = done !== null;
  return (
    <Dialog
      visible={visible}
      title="Update available"
      message={
        failed
          ? "The update couldn't be installed. Check your internet connection and try again."
          : `Version ${update.version} is ready to install. You have version ${INSTALLED_VERSION}. Your games and medals are kept.`
      }
      onClose={close}>
      <Button
        label={loading ? `Downloading ${Math.floor(done * 100)}%` : failed ? 'Try again' : 'Install'}
        disabled={loading}
        onPress={install}
      />
      <Button kind="plain" label={loading ? 'Cancel' : 'Later'} onPress={close} />
      {onSkip && !loading ? <Button kind="plain" label="Don't show again" onPress={onSkip} /> : null}
    </Dialog>
  );
}
