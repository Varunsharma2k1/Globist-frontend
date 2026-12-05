import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { tintFor, iconFor, KIND_LABEL } from '../utils/hubStyle';
import { itemImageFor } from '../utils/hubImages';

/** "Don't miss this": a 2×2 grid of photo cards (gem, food, experience, stay). */
export default function DontMissGrid({ items, onOpen, regionKey }) {
  const { colors } = useTheme();
  return (
    <View style={styles.grid}>
      {items.map((item) => {
        const tint = tintFor(item.kind, colors.mode);
        const Icon = iconFor(item.kind);
        const photo = itemImageFor(item, regionKey);
        return (
          <PressableScale
            key={item.slug}
            onPress={() => onOpen(item)}
            style={[styles.card, { backgroundColor: tint.bg }]}
            accessibilityRole="button"
            accessibilityLabel={`${KIND_LABEL[item.kind] || ''}: ${item.title}`}
          >
            <View style={styles.media}>
              {photo ? (
                <Image
                  source={photo}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={200}
                  cachePolicy="memory-disk"
                />
              ) : null}
              <View style={[styles.chip, { backgroundColor: tint.bg }]}>
                <Icon size={12} color={tint.fg} strokeWidth={2.4} />
                <Text style={[styles.kind, { color: tint.fg }]}>{KIND_LABEL[item.kind]}</Text>
              </View>
            </View>
            <View style={styles.copy}>
              <Text style={[styles.title, { color: tint.fg }]} numberOfLines={2}>
                {item.title}
              </Text>
              {item.meta ? (
                <Text style={[styles.meta, { color: tint.fg }]} numberOfLines={2}>
                  {item.meta}
                </Text>
              ) : null}
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  card: { width: '48.4%', borderRadius: RADIUS.md, overflow: 'hidden' },
  media: { height: 96, backgroundColor: 'rgba(0,0,0,0.06)' },
  chip: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  kind: {
    ...FONTS.semibold,
    fontSize: 10.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginLeft: 4,
  },
  copy: { padding: SPACING.md - 4, paddingTop: SPACING.sm + 2, minHeight: 84 },
  title: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  meta: { ...FONTS.body, fontSize: 12.5, lineHeight: 17, marginTop: 4, opacity: 0.8 },
});
