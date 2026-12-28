import React from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { ArrowLeft, MoreHorizontal } from 'lucide-react-native';
import TypeFilter from './TypeFilter';
import { useTheme } from '../../../hooks/useTheme';
import { useTopInset } from '../../../hooks/useTopInset';
import { SPACING, RADIUS, FONTS, LAYOUT } from '../../../theme';

const BTN = 44;
const PHOTO = 56;

/**
 * Top of a community page, kept calm: back and "…" (opens About), then the
 * community's photo with its name and one-line tagline, then the post-type
 * filters as plain text. Members, rules, share and leave live in About.
 */
export default function CommunityHeader({ community, onBack, onMore, typeFilter, onTypeFilter }) {
  const topInset = useTopInset();
  const { colors } = useTheme();
  const round = [styles.round, { backgroundColor: colors.surfaceMuted }];

  return (
    <View>
      <View style={[styles.wrap, { paddingTop: topInset + SPACING.sm }]}>
        <View style={styles.topRow}>
          <Pressable
            style={({ pressed }) => [round, pressed && styles.pressed]}
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <ArrowLeft size={20} color={colors.ink} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [round, pressed && styles.pressed]}
            onPress={onMore}
            accessibilityRole="button"
            accessibilityLabel={`About ${community.name}`}
          >
            <MoreHorizontal size={20} color={colors.ink} />
          </Pressable>
        </View>

        <View style={styles.identity}>
          <Image
            source={community.cover}
            style={[styles.photo, { backgroundColor: colors.surfaceMuted }]}
            accessibilityIgnoresInvertColors
          />
          <View style={styles.texts}>
            <Text style={[styles.name, { color: colors.ink }]} numberOfLines={2}>
              {community.name}
            </Text>
            {community.tagline ? (
              <Text style={[styles.tagline, { color: colors.textMuted }]} numberOfLines={1}>
                {community.tagline}
              </Text>
            ) : null}
          </View>
        </View>
      </View>

      <View style={styles.filters}>
        <TypeFilter value={typeFilter} onChange={onTypeFilter} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: SPACING.lg,
    width: '100%',
    maxWidth: LAYOUT.contentMaxWidth,
    alignSelf: 'center',
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between' },
  round: {
    width: BTN,
    height: BTN,
    borderRadius: BTN / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
  identity: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  photo: { width: PHOTO, height: PHOTO, borderRadius: RADIUS.md },
  texts: { flex: 1, gap: 2 },
  name: { ...FONTS.bold, fontSize: 28, lineHeight: 34 },
  tagline: { ...FONTS.body, fontSize: 12, lineHeight: 16 },
  filters: {
    width: '100%',
    maxWidth: LAYOUT.contentMaxWidth,
    alignSelf: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
});
