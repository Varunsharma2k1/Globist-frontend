import React from 'react';
import Svg, { Rect } from 'react-native-svg';

// Bar widths (px); gaps are fixed. Purely decorative.
const BARS = [3, 1.5, 4, 1.5, 2.5, 4, 1.5, 3, 1.5, 4, 2, 1.5, 3.5, 1.5, 3, 3];
const GAP = 2.2;

/**
 * Decorative barcode on upcoming tickets.
 * TODO: swap for a real check-in QR code once operators can scan passes.
 */
export default function Barcode({ color, height = 30 }) {
  let x = 0;
  const rects = BARS.map((w, i) => {
    const r = <Rect key={i} x={x} y={0} width={w} height={height} fill={color} />;
    x += w + GAP;
    return r;
  });
  return (
    <Svg
      width={x - GAP}
      height={height}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {rects}
    </Svg>
  );
}
