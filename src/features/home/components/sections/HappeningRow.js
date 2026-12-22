import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import { tintFor, iconFor } from '../../../regionHub/utils/hubStyle';
import { cardTag, isLiveTag } from '../../../happening/utils/openHappening';
import { coverFor } from './HappeningCard';
import { LiveDot } from './motion';
import { T, TITLE_SCALE } from './layout';

const THUMB = 84;

/**
 * One row in the "Happening now" list and "More in <state>": photo thumb,
 * kind + when, title, its one-line summary and place.
 */
export default function HappeningRow({ item, onPress }) {
  const { colors } = useTheme();
  const f = colors.feature;
  const tint = tintFor(item.kind, colors.mode);
  const Icon = iconFor(item.kind);
  const live = isLiveTag(item);
  const tag = cardTag(item);
  const where = [item.place, item.state].filter(Boolean).join(', ');
  return (
    <PressableScale
      onPress={() => onPress(item)}
      scaleTo={0.98}
      style={styles.row}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${where}. ${tag}`}
    >
      <View style={[styles.thumb, { backgroundColor: f.placeholder }]}>
        <Image
          source={coverFor(item)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={150}
        />
        <View style={[styles.kind, { backgroundColor: tint.bg }]}>
          <Icon size={12} color={tint.fg} strokeWidth={2.4} />
        </View>
      </View>
      <View style={styles.copy}>
        <View style={styles.tagRow}>
          {live ? <LiveDot color={f.live} size={6} /> : null}
          <Text style={[T.tag, { color: live ? colors.ink : colors.textMuted }]}>{tag}</Text>
        </View>
        <Text
          style={[T.eventTitle, { color: colors.heading }]}
          numberOfLines={2}
          maxFontSizeMultiplier={TITLE_SCALE}
        >
          {item.title}
        </Text>
        {item.meta ? (
          <Text style={[T.meta, { color: colors.text }]} numberOfLines={2}>
            {item.meta}
          </Text>
        ) : null}
        {where ? (
          <Text style={[T.meta, { color: colors.textMuted }]} numberOfLines={1}>
            {where}
          </Text>
        ) : null}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  thumb: { width: THUMB, height: THUMB, borderRadius: 20, overflow: 'hidden' },
  kind: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, gap: 3 },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
