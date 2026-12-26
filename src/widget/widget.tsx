import type { WidgetData } from './data';

/**
 * There is a widget only on Android. See widget.android.tsx. This file has to end in
 * .tsx too, or the bundler would pick it on Android as well.
 */
export function registerWidget() {}

export function updateWidget(_data: WidgetData) {}
