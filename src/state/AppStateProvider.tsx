import { createContext, Dispatch, PropsWithChildren, use, useEffect, useReducer, useState } from 'react';

import type { DateKey } from '../game/daily';
import { Action, AppState, initialState, reducer } from './reducer';
import { loadState, saveState } from './storage';
import { useToday } from './useToday';
import { WidgetData, widgetData } from '../widget/data';
import { updateWidget } from '../widget/widget';

type Context = { state: AppState; dispatch: Dispatch<Action>; today: DateKey };

const StateContext = createContext<Context | null>(null);

/** Holds the games, medals, stats and settings, and keeps a copy on the phone after every change. */
export function AppStateProvider({ children, onReady }: PropsWithChildren<{ onReady: () => void }>) {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [ready, setReady] = useState(false);
  const today = useToday();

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

  // The widget needs a new picture only when what it shows has changed, not every second.
  const widget = JSON.stringify(widgetData(state, today));
  useEffect(() => {
    if (ready) updateWidget(JSON.parse(widget) as WidgetData);
  }, [ready, widget]);

  return <StateContext value={{ state, dispatch, today }}>{ready ? children : null}</StateContext>;
}

export function useAppState() {
  const context = use(StateContext);
  if (!context) throw new Error('useAppState needs an AppStateProvider above it');
  return context;
}
