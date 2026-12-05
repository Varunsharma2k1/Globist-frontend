import React, { memo, useMemo } from 'react';
import Svg, { Path } from 'react-native-svg';
import MAP from '../features/indiaMap/data/indiaMap.json';

const BY_ID = new Map(MAP.states.map((s) => [s.id, s]));

/**
 * The outline of one Indian state, from the same data as the India map.
 * Plain SVG (not Skia): many small static shapes in a list, and SVG redraws
 * reliably on theme changes and remounts, where small Skia canvases could
 * come up blank.
 */
function StateShape({ code, size = 64, color, strokeColor, strokeWidth = 1.2, inset = 0.88 }) {
  const shape = BY_ID.get(code);
  const viewBox = useMemo(() => {
    if (!shape) return null;
    const [x0, y0, x1, y1] = shape.bbox;
    const w = Math.max(x1 - x0, 1);
    const h = Math.max(y1 - y0, 1);
    // Square box around the shape, padded so it fills `inset` of the size.
    const side = Math.max(w, h) / inset;
    return {
      box: `${x0 - (side - w) / 2} ${y0 - (side - h) / 2} ${side} ${side}`,
      stroke: (strokeWidth * side) / size,
    };
  }, [shape, size, inset, strokeWidth]);
  if (!shape) return null;

  return (
    <Svg width={size} height={size} viewBox={viewBox.box} pointerEvents="none">
      <Path
        d={shape.d}
        fill={color}
        fillRule="evenodd"
        stroke={strokeColor || 'none'}
        strokeWidth={strokeColor ? viewBox.stroke : 0}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export default memo(StateShape);
