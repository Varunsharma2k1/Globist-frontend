import React from 'react';
import { Modal, View, Text, Pressable, StyleSheet, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { X, ArrowRight, ExternalLink } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { tintFor, iconFor, KIND_LABEL, sectionTitle } from '../utils/hubStyle';
import { itemImageFor } from '../utils/hubImages';

/**
 * Detail sheet for a happening / don't-miss item. Opens the linked spot when
 * the item has one, and credits the news source it came from (https only).
 * RN Modal (same pattern as ExploreFilterSheet).
 */
const openSource = (url) => {
  if (/^https:\/\//.test(url)) Linking.openURL(url).catch(() => {});
};

export default function ItemSheet({ item, onClose, onOpenSpot, regionKey }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  if (!item) return null;
  const tint = tintFor(item.kind, colors.mode);
  const Icon = iconFor(item.kind);
  const photo = itemImageFor(item, regionKey);

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close" />
      <View
        style={[
          styles.sheet,
          { backgroundColor: colors.surface, paddingBottom: insets.bottom + SPACING.md },
        ]}
      >
        <View style={[styles.grabber, { backgroundColor: colors.divider }]} />
        {photo ? (
          <View style={[styles.photo, { backgroundColor: tint.bg }]}>
            <Image
              source={photo}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              transition={200}
              cachePolicy="memory-disk"
            />
          </View>
        ) : null}
        <View style={styles.headRow}>
          <View style={[styles.badge, { backgroundColor: tint.bg }]}>
            <Icon size={14} color={tint.fg} strokeWidth={2.3} />
            <Text style={[styles.badgeText, { color: tint.fg }]}>{KIND_LABEL[item.kind]}</Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close">
            <X size={22} color={colors.textMuted} />
          </Pressable>
        </View>
        <Text style={[sectionTitle, { color: colors.heading }]}>{item.title}</Text>
        {item.meta ? (
          <Text style={[styles.meta, { color: colors.textMuted }]}>{item.meta}</Text>
        ) : null}
        {item.body ? <Text style={[styles.body, { color: colors.text }]}>{item.body}</Text> : null}
        {item.source?.url ? (
          <Pressable
            onPress={() => openSource(item.source.url)}
            style={styles.source}
            hitSlop={8}
            accessibilityRole="link"
            accessibilityLabel={`Open source: ${item.source.name}`}
          >
            <Text style={[styles.sourceText, { color: colors.textMuted }]} numberOfLines={1}>
              Source · {item.source.name}
            </Text>
            <ExternalLink size={13} color={colors.textMuted} />
          </Pressable>
        ) : null}
        {item.place && onOpenSpot ? (
          <Pressable
            onPress={() => onOpenSpot(item.place)}
            style={({ pressed }) => [
              styles.cta,
              { backgroundColor: colors.ink },
              pressed && { opacity: 0.85 },
            ]}
            accessibilityRole="button"
          >
            <Text style={[styles.ctaText, { color: colors.inkContrast }]}>Explore this spot</Text>
            <ArrowRight size={18} color={colors.inkContrast} />
          </Pressable>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
  },
  grabber: { alignSelf: 'center', width: 38, height: 5, borderRadius: 3, marginBottom: SPACING.md },
  photo: { height: 172, borderRadius: RADIUS.md, overflow: 'hidden', marginBottom: SPACING.md },
  headRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md - 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  badgeText: { ...FONTS.semibold, fontSize: 12, marginLeft: 5 },
  meta: { ...FONTS.body, fontSize: 14, marginTop: 4 },
  body: { ...FONTS.body, fontSize: 15, lineHeight: 22, marginTop: SPACING.md },
  source: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: SPACING.md },
  sourceText: { ...FONTS.semibold, fontSize: 13, flexShrink: 1 },
  cta: {
    marginTop: SPACING.lg,
    height: 50,
    borderRadius: RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: { ...FONTS.semibold, fontSize: 16 },
});
