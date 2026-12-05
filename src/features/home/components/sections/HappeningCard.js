import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import PressableScale from '../../../../components/PressableScale';
import GradientScrim from '../../../../components/GradientScrim';
import { useTheme } from '../../../../hooks/useTheme';
import { heroImageFor } from '../../../regionHub/utils/hubImages';
import { LiveDot } from './motion';
import { T, TITLE_SCALE } from './layout';

export const CARD_W = 220;
export const CARD_H = 260;

/** Cover photo (the spot's, else the state's), or nothing (placeholder colour). */
export const coverFor = (item) =>
  item.coverUrl ? { uri: item.coverUrl } : heroImageFor({ key: item.regionKey })?.source || null;

/** One "Happening now" card: photo, time tag, title and "Place, State". */
export default function HappeningCard({ item, onPress, width = CARD_W, height = CARD_H }) {
  const { colors } = useTheme();
  const f = colors.feature;
  const where = [item.place, item.state].filter(Boolean).join(', ');
  const live = item.tag?.startsWith('LIVE');
  return (
    <PressableScale
      onPress={() => onPress(item)}
      scaleTo={0.97}
      style={[styles.card, { width, height, backgroundColor: f.placeholder }]}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${where}. ${item.tag}`}
    >
      <Image
        source={coverFor(item)}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        cachePolicy="memory-disk"
        transition={200}
      />
      <GradientScrim
        stops={[
          [0.35, 'transparent'],
          [0.92, f.scrim],
          [1, f.scrim],
        ]}
        style={styles.scrim}
      />
      <View style={[styles.tag, { backgroundColor: f.onPhoto }]}>
        {live ? <LiveDot color={f.live} size={6} /> : null}
        <Text style={[T.tag, { color: f.text }]}>{item.tag}</Text>
      </View>
      <View>
        <Text
          style={[T.eventTitle, { color: f.text }]}
          numberOfLines={2}
          maxFontSizeMultiplier={TITLE_SCALE}
        >
          {item.title}
        </Text>
        {where ? (
          <Text style={[T.meta, styles.where, { color: f.muted }]} numberOfLines={1}>
            {where}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  scrim: { position: 'absolute', top: -2, left: -2, right: -2, bottom: -2 },
  card: { borderRadius: 24, overflow: 'hidden', padding: 14, justifyContent: 'space-between' },
  tag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    height: 26,
    borderRadius: 13,
  },
  where: { marginTop: 3 },
});
