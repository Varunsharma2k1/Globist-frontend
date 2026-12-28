import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import { spotImageFor } from '../../../regionHub/utils/hubImages';
import { POPULAR_PLACES } from '../../data/popularPlaces';
import { PAD, TITLE_SCALE } from './layout';

const SIZE = 84; // outer circle
const RING = 2;
const INSET = 3; // space between the ring and the photo
const PHOTO = SIZE - (RING + INSET) * 2;

/**
 * "Popular places": city circles (story-style ring, decoration only) that
 * open each place's city page. Bundled photos, no network, so it shows even
 * when /home is loading or failed.
 */
export default function PopularPlacesSection({ onOpen }) {
  const { colors, resolvedScheme } = useTheme();
  const ring = resolvedScheme === 'dark' ? colors.white : colors.ink;
  return (
    <View>
      <Text
        style={[styles.heading, { color: colors.heading }]}
        maxFontSizeMultiplier={TITLE_SCALE}
        accessibilityRole="header"
      >
        Popular places
      </Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {POPULAR_PLACES.map((p) => (
          <PressableScale
            key={p.spotKey}
            onPress={() => onOpen(p)}
            scaleTo={0.94}
            style={styles.item}
            accessibilityRole="button"
            accessibilityLabel={`Open ${p.name}`}
          >
            <View style={[styles.ring, { borderColor: ring }]}>
              <Image
                source={spotImageFor({ key: p.spotKey })}
                style={[styles.photo, { backgroundColor: colors.surfaceMuted }]}
                contentFit="cover"
                transition={0}
              />
            </View>
            <Text
              style={[styles.name, { color: colors.ink }]}
              numberOfLines={1}
              maxFontSizeMultiplier={TITLE_SCALE}
            >
              {p.name}
            </Text>
          </PressableScale>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  heading: {
    ...FONTS.semibold,
    fontSize: 16,
    lineHeight: 21,
    paddingHorizontal: PAD,
    marginBottom: 12,
  },
  row: { paddingHorizontal: PAD, gap: 18 },
  item: { minWidth: SIZE, alignItems: 'center' },
  ring: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: RING,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: PHOTO, height: PHOTO, borderRadius: PHOTO / 2 },
  name: { ...FONTS.body, fontSize: 13, lineHeight: 17, marginTop: 6 },
});
