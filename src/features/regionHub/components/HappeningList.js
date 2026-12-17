import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { tintFor, iconFor } from '../utils/hubStyle';
import { itemImageFor } from '../utils/hubImages';

/** "Happening now": weather, events and road status, one card each with air between. */
export default function HappeningList({ items, onOpen, regionKey }) {
  const { colors } = useTheme();
  return (
    <View style={styles.list}>
      {items.map((item) => {
        const tint = tintFor(item.kind, colors.mode);
        const Icon = iconFor(item.kind);
        const photo = itemImageFor(item, regionKey);
        return (
          <Pressable
            key={item.slug}
            onPress={() => onOpen(item)}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: colors.surfaceMuted },
              pressed && { opacity: 0.6 },
            ]}
          >
            <View style={[styles.thumb, { backgroundColor: tint.bg }]}>
              {photo ? (
                <Image
                  source={photo}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={200}
                  cachePolicy="memory-disk"
                />
              ) : null}
              <View style={[styles.badge, { backgroundColor: tint.bg }]}>
                <Icon size={12} color={tint.fg} strokeWidth={2.4} />
              </View>
            </View>
            <View style={styles.copy}>
              <View style={styles.texts}>
                <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
                  {item.title}
                </Text>
                {item.meta ? (
                  <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
                    {item.meta}
                  </Text>
                ) : null}
              </View>
              <ChevronRight size={16} color={colors.textMuted} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: SPACING.sm + 2 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    padding: SPACING.sm + 2,
    overflow: 'hidden',
  },
  thumb: {
    width: 56,
    height: 56,
    borderRadius: 12,
    overflow: 'hidden',
    marginRight: SPACING.md - 4,
  },
  badge: {
    position: 'absolute',
    right: 3,
    bottom: 3,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, flexDirection: 'row', alignItems: 'center', paddingRight: SPACING.xs },
  texts: { flex: 1, paddingRight: SPACING.sm },
  title: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  meta: { ...FONTS.body, fontSize: 13, marginTop: 2 },
});
