import React, { useMemo } from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import IndiaMapCanvas from '../../../indiaMap/components/IndiaMapCanvas';
import { MAP_W, MAP_H } from '../../../indiaMap/geo/mapGeometry';
import { formatCount } from '../../../indiaMap/utils/bubbles';
import { LiveDot, useCountUp } from './motion';
import { PAD, T, TITLE_SCALE } from './layout';

const H = 170;
const NO_PINS = [];
const NO_STATES = new Set();

/** "Live map" card: copy on the left, the whole of India fitted on the right. */
export default function HomeMapCard({ stats, onPress }) {
  const { colors } = useTheme();
  const f = colors.feature;
  const { width: winW } = useWindowDimensions();
  const w = winW - PAD * 2;
  // Fit all of India into the right ~40% of the card, with clear space on every
  // side so Ladakh and the northeast never touch the rounded edges.
  const s0 = Math.min((H - 50) / MAP_H, (w * 0.4) / MAP_W);
  const mapLeft = w - MAP_W * s0 - 24;
  const scale = useSharedValue(s0);
  const tx = useSharedValue(mapLeft);
  const ty = useSharedValue((H - MAP_H * s0) / 2);
  const camera = useMemo(() => ({ scale, tx, ty }), [scale, tx, ty]);
  const spots = useCountUp(stats?.spots || 0);
  const tapes = useCountUp(stats?.tapes || 0);

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.97}
      style={styles.card}
      accessibilityRole="button"
      accessibilityLabel="Live map: what's happening across India"
    >
      <IndiaMapCanvas
        camera={camera}
        statesWithPlaces={NO_STATES}
        places={NO_PINS}
        pinKey=""
        borderScale={s0}
      />
      <View style={[styles.copy, { width: mapLeft - 26 }]} pointerEvents="none">
        <View style={styles.tagRow}>
          <LiveDot color={f.mapTag} />
          <Text style={[T.tag, { color: f.mapTag }]}>LIVE MAP</Text>
        </View>
        <Text
          style={[T.bigTitle, { color: f.text }]}
          numberOfLines={2}
          maxFontSizeMultiplier={TITLE_SCALE}
        >
          What’s happening across India
        </Text>
        {stats ? (
          <Text style={[T.meta, { color: f.muted }]} numberOfLines={1}>
            {formatCount(spots)} {stats.spots === 1 ? 'spot' : 'spots'} · {formatCount(tapes)}{' '}
            {stats.tapes === 1 ? 'tape' : 'tapes'}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: { height: H, borderRadius: 26, overflow: 'hidden', marginHorizontal: PAD },
  copy: { position: 'absolute', left: 18, top: 18, bottom: 18, justifyContent: 'center', gap: 6 },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
});
