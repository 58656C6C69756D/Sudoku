import { FlexWidget, SvgWidget, TextWidget } from 'react-native-android-widget';

import { flameSvg } from '../components/flameSvg';
import { medalSvg } from '../components/medalSvg';
import { fromDateKey } from '../game/daily';
import { THEMES } from '../theme';
import type { WidgetData } from './data';

const COLORS = {
  light: { background: '#FFFFFF', ink: '#18181B', muted: '#62626B', empty: '#DCDCE0' },
  dark: { background: '#1C1C20', ink: '#F4F4F5', muted: '#A3A3AD', empty: '#3A3A42' },
} as const;

type Props = { data: WidgetData; theme: 'light' | 'dark'; width: number; height: number };

/** A day without a medal: a filled circle, or an outlined one for today. */
const emptySvg = (color: string, isToday: boolean) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="${isToday ? 25 : 27}" ` +
  `fill="${isToday ? 'none' : color}" stroke="${color}" stroke-width="${isToday ? 6 : 0}"/></svg>`;

/**
 * The home screen widget. Android draws it from these special components and shows it as a picture,
 * so it can't move, and it can't use the app's own components.
 */
export function DailyWidget({ data, theme, width, height }: Props) {
  const { streak, lit, status, week } = data;
  const colors = COLORS[theme];
  const accent = THEMES[theme][data.color].accent;
  const wide = width >= 230;
  const mark = wide ? Math.min(34, (width - 32) / 7 - 6) : 0;
  const showNumbers = height >= 130;

  return (
    <FlexWidget
      clickAction="OPEN_URI"
      clickActionData={{ uri: 'sudoku://daily' }}
      accessibilityLabel={`Daily puzzle. ${status}. Streak ${streak}.`}
      style={{
        width: 'match_parent',
        height: 'match_parent',
        flexDirection: 'column',
        justifyContent: wide ? 'space-between' : 'center',
        alignItems: wide ? 'flex-start' : 'center',
        padding: 14,
        borderRadius: 24,
        backgroundColor: colors.background,
      }}>
      <FlexWidget style={{ flexDirection: wide ? 'row' : 'column', alignItems: 'center' }}>
        <SvgWidget svg={flameSvg(streak, lit)} style={{ width: 40, height: 45 }} />
        <FlexWidget
          style={{ flexDirection: 'column', alignItems: wide ? 'flex-start' : 'center', marginLeft: wide ? 12 : 0 }}>
          <TextWidget
            text={streak === 1 ? '1 day' : `${streak} days`}
            maxLines={1}
            style={{ fontSize: 20, fontWeight: '700', color: colors.ink }}
          />
          <TextWidget
            text={status}
            maxLines={wide ? 1 : 2}
            truncate="END"
            style={{ fontSize: 13, color: colors.muted, textAlign: wide ? 'left' : 'center' }}
          />
        </FlexWidget>
      </FlexWidget>
      {wide ? (
        <FlexWidget style={{ width: 'match_parent', flexDirection: 'row', justifyContent: 'space-between' }}>
          {week.map(({ day, medal, difficulty }, i) => {
            const isToday = i === week.length - 1;
            const color = isToday ? accent : colors.empty;
            return (
              <FlexWidget key={day} style={{ flexDirection: 'column', alignItems: 'center' }}>
                <SvgWidget
                  svg={medal && difficulty ? medalSvg(medal, difficulty) : emptySvg(color, isToday)}
                  style={{ width: mark, height: mark }}
                />
                {showNumbers ? (
                  <TextWidget
                    text={`${fromDateKey(day).getDate()}`}
                    style={{ fontSize: 12, color: isToday ? accent : colors.muted }}
                  />
                ) : null}
              </FlexWidget>
            );
          })}
        </FlexWidget>
      ) : null}
    </FlexWidget>
  );
}
