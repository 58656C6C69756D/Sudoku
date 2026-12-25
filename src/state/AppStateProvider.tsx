import { createContext, Dispatch, PropsWithChildren, use, useEffect, useReducer, useState } from 'react';

import { Action, AppState, initialState, reducer } from './reducer';
import { loadState, saveState } from './storage';

const StateContext = createContext<[AppState, Dispatch<Action>] | null>(null);

/** Holds the game, stats and settings, and keeps a copy on the phone after every change. */
export function AppStateProvider({ children, onReady }: PropsWithChildren<{ onReady: () => void }>) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadState().then((saved) => {
      dispatch({ type: 'restore', state: saved });
      setReady(true);
      onReady();
    });
  }, [onReady]);

  useEffect(() => {
    if (ready) saveState(state);
  }, [ready, state]);

  return <StateContext value={[state, dispatch]}>{ready ? children : null}</StateContext>;
}

export function useAppState() {
  const context = use(StateContext);
  if (!context) throw new Error('useAppState needs an AppStateProvider above it');
  return context;
}
