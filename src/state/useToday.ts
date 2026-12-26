import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { DateKey, toDateKey } from '../game/daily';

/** Today's date, kept up to date while the app is open and when it comes back to the front. */
export function useToday(): DateKey {
  const [today, setToday] = useState(() => toDateKey(new Date()));

  useEffect(() => {
    const update = () => setToday(toDateKey(new Date()));
    const timer = setInterval(update, 10_000);
    const subscription = AppState.addEventListener('change', update);
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, []);

  return today;
}
