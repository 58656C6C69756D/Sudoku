import { registerWidgetTaskHandler, requestWidgetUpdate, WidgetInfo } from 'react-native-android-widget';

import { toDateKey } from '../game/daily';
import { loadState } from '../state/storage';
import { DailyWidget } from './DailyWidget';
import { WidgetData, widgetData } from './data';

function render(data: WidgetData, { width, height }: WidgetInfo) {
  const draw = (theme: 'light' | 'dark') => (
    <DailyWidget data={data} theme={theme} width={width} height={height} />
  );
  return data.theme === 'system' ? { light: draw('light'), dark: draw('dark') } : draw(data.theme);
}

/**
 * Draws the widget when the phone asks, without the app being open. That happens when it's added or
 * resized, and every half hour, which is how it learns that a new day has started.
 */
export function registerWidget() {
  registerWidgetTaskHandler(async ({ widgetAction, widgetInfo, renderWidget }) => {
    if (widgetAction === 'WIDGET_DELETED' || widgetAction === 'WIDGET_CLICK') return;
    renderWidget(render(widgetData(await loadState(), toDateKey(new Date())), widgetInfo));
  });
}

/** Draws the widget again after something changed in the app. */
export function updateWidget(data: WidgetData) {
  requestWidgetUpdate({ widgetName: 'DailyWidget', renderWidget: (info) => render(data, info) }).catch((error) =>
    console.warn('Could not update the widget', error),
  );
}
