/**
 * Home block (below the carousel): a static preview of the India map with
 * pins. Tapping opens the full interactive IndiaMap screen.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, RADIUS, SPACING } from '../../../theme';
import { MAP_THEME } from '../config/mapTheme';
import { MAP_W, MAP_H } from '../geo/mapGeometry';
import { usePlaces } from '../hooks/usePlaces';
import { formatCount } from '../utils/bubbles';
import IndiaMapCanvas from './IndiaMapCanvas';
import * as catalog from '../../../cache/catalog';

const CARD_HEIGHT = 230;
const NO_PINS = [];

/** `bare`: no outer padding/shadow, for use as a tile inside the home grid. */
export default function IndiaMapTeaserCard({ navigation, bare = false }) {
  const { shadow } = useTheme();
  const { places } = usePlaces();
  // Card width is known up front (screen width minus the card's side padding), so the
  // camera values are created with the RIGHT numbers. Setting them after mount left
  // Skia drawing a stale camera (an empty patch of ocean) until something moved.
  const { width: winW } = useWindowDimensions();
  const w = winW - SPACING.lg * 2;
  // Map takes at most the right half of the card; the text gets exactly the
  // space to its left, so the two never overlap on any screen width.
  const s0 = Math.min((CARD_HEIGHT - 16) / MAP_H, (w * 0.5) / MAP_W);
  const mapLeft = w - MAP_W * s0 - 8;
  const textWidth = Math.max(120, mapLeft - SPACING.md - SPACING.sm);
  const scale = useSharedValue(s0);
  const tx = useSharedValue(mapLeft);
  const ty = useSharedValue(8);
  const camera = useMemo(() => ({ scale, tx, ty }), [scale, tx, ty]);

  const statesWithPlaces = useMemo(() => new Set(places.map((p) => p.state)), [places]);
  // Real numbers (playable tapes + distinct tagged locations), preloaded
  // during the splash; refreshed here, kept as-is when offline.
  const [stats, setStats] = useState(() => catalog.peek('tapeStats') || null);
  useEffect(() => {
    let alive = true;
    catalog
      .load('tapeStats')
      .then((data) => alive && setStats(data))
      .catch(() => {}); // offline with no snapshot: the line stays hidden
    const unsubscribe = catalog.subscribe((key) => {
      if (key === 'tapeStats' && alive) setStats(catalog.peek('tapeStats'));
    });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  return (
    <View style={bare ? null : styles.wrap}>
      <Pressable
        onPress={() => navigation.navigate('IndiaMap')}
        style={[styles.card, bare ? styles.bareCard : shadow]}
        accessibilityRole="button"
        accessibilityLabel="Open the live map of India"
      >
        <IndiaMapCanvas
          camera={camera}
          statesWithPlaces={statesWithPlaces}
          places={NO_PINS}
          pinKey=""
          borderScale={s0}
        />
        <View style={[styles.text, { width: textWidth }]} pointerEvents="none">
          <Text style={styles.kicker}>LIVE MAP</Text>
          <Text style={styles.title}>What’s happening across India</Text>
          {stats ? (
            <Text style={styles.stat}>
              {formatCount(stats.spots)} {stats.spots === 1 ? 'spot' : 'spots'} ·{' '}
              {formatCount(stats.tapes)} {stats.tapes === 1 ? 'tape' : 'tapes'}
            </Text>
          ) : null}
          <View style={styles.cta}>
            <Text style={styles.ctaText}>Explore map ›</Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.lg },
  card: { height: CARD_HEIGHT, borderRadius: RADIUS.md, overflow: 'hidden' },
  bareCard: { borderRadius: RADIUS.lg },
  text: {
    position: 'absolute',
    left: SPACING.md,
    top: SPACING.md,
    bottom: SPACING.md,
    justifyContent: 'center',
  },
  kicker: { ...FONTS.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 1.2, color: '#EE8A65' },
  title: {
    ...FONTS.heading,
    fontSize: 18,
    lineHeight: 23,
    color: MAP_THEME.sheetText,
    marginTop: 4,
  },
  stat: { ...FONTS.body, fontSize: 14, lineHeight: 19, color: MAP_THEME.sheetMuted, marginTop: 6 },
  cta: {
    alignSelf: 'flex-start',
    marginTop: SPACING.md,
    backgroundColor: MAP_THEME.bubble.badgeBackground,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  ctaText: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: MAP_THEME.bubble.badgeText },
});
