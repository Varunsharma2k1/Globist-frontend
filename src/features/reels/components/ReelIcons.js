import React from 'react';
import Svg, { Path, Circle } from 'react-native-svg';

/**
 * The reel rail's icons, drawn to look soft and rounded (Instagram-style):
 * thin even strokes, round joins and ends, no sharp corners.
 * All drawn on a 24×24 grid and scaled to `size`.
 *
 *   <HeartIcon size={30} filled color="#FF3B5C" />
 */
const STROKE = 2;
const round = { strokeLinejoin: 'round', strokeLinecap: 'round' };

/** Heart: wide, round lobes, a soft dip on top and a soft point. `filled` → solid (liked). */
export function HeartIcon({ size = 28, color = '#FFFFFF', filled = false }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 20.6c-.4 0-.8-.1-1.1-.4C7.6 17.4 2.6 13.4 2.6 8.7c0-2.9 2.2-5.1 4.9-5.1 1.7 0 3.1.8 4.1 2.1Q12 6.2 12.4 5.7c1-1.3 2.4-2.1 4.1-2.1 2.7 0 4.9 2.2 4.9 5.1 0 4.7-5 8.7-8.3 11.5-.3.3-.7.4-1.1.4Z"
        fill={filled ? color : 'none'}
        stroke={color}
        strokeWidth={filled ? 0 : STROKE}
        {...round}
      />
    </Svg>
  );
}

/** Comment: a round speech bubble with its little tail (rounded tip) at the bottom RIGHT. */
export function CommentIcon({ size = 28, color = '#FFFFFF' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M20.4 16.8A9.3 9.3 0 1 0 16.9 20.3L20.14 21.09Q21.4 21.4 21.12 20.13Z"
        fill="none"
        stroke={color}
        strokeWidth={STROKE}
        {...round}
      />
    </Svg>
  );
}

/**
 * Share: a paper plane seen from above, Instagram-style: flat top edge,
 * nose at the top right, point at the bottom, and a fold line from the
 * nose to the notch on the left. Every corner is a wide curve (C…), so
 * nothing looks sharp.
 */
export function ShareIcon({ size = 28, color = '#FFFFFF' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M19.3 3.5 4.7 3.5C3.5 3.5 3.27 4.07 4.11 4.91L9.11 9.91C9.4 10.2 9.67 10.67 9.77 11.08L11.61 18.46C11.91 19.62 12.48 19.7 13.06 18.64L20.34 5.26C20.92 4.2 20.5 3.5 19.3 3.5Z"
        fill="none"
        stroke={color}
        strokeWidth={STROKE}
        {...round}
      />
      <Path d="M19.4 4.62 9.6 10.4" fill="none" stroke={color} strokeWidth={STROKE} {...round} />
    </Svg>
  );
}

/** More: three round dots. */
export function MoreIcon({ size = 24, color = '#FFFFFF' }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx="5" cy="12" r="1.7" fill={color} />
      <Circle cx="12" cy="12" r="1.7" fill={color} />
      <Circle cx="19" cy="12" r="1.7" fill={color} />
    </Svg>
  );
}
