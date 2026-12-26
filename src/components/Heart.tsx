import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../theme';

export const HEART_SIZE = 21;

export const HEART =
  'M12 21S2 14.8 2 8.2C2 4.8 4.6 2.4 7.6 2.4C9.5 2.4 11.1 3.4 12 4.9C12.9 3.4 14.5 2.4 16.4 2.4C19.4 2.4 22 4.8 22 8.2C22 14.8 12 21 12 21Z';

export function Heart({ full }: { full: boolean }) {
  const theme = useTheme();
  return (
    <Svg width={HEART_SIZE} height={HEART_SIZE} viewBox="0 0 24 24">
      <Path
        d={HEART}
        fill={full ? theme.accent : theme.surface}
        stroke={full ? theme.accent : theme.line}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}
