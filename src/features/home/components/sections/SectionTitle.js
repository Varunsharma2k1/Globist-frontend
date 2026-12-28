import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS } from '../../../../theme';
import { PAD, T, TITLE_SCALE } from './layout';

/**
 * A Home section title (26px system semibold), optional subtitle, and
 * on the right either "See all" or a quiet `meta` label ("1 of 5", streak).
 */
export default function SectionTitle({ title, subtitle, onSeeAll, meta, metaLabel, style }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, style]}>
      <View style={styles.row}>
        <Text
          style={[styles.title, { color: colors.heading }]}
          numberOfLines={1}
          maxFontSizeMultiplier={TITLE_SCALE}
          accessibilityRole="header"
        >
          {title}
        </Text>
        {onSeeAll ? (
          <Pressable
            onPress={onSeeAll}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={`See all ${title}`}
          >
            <Text
              style={[T.subtitle, { color: colors.verified }]}
              maxFontSizeMultiplier={TITLE_SCALE}
            >
              See all
            </Text>
          </Pressable>
        ) : meta ? (
          <Text
            style={[T.meta, { color: colors.home.faint }]}
            maxFontSizeMultiplier={TITLE_SCALE}
            accessibilityLabel={metaLabel}
          >
            {meta}
          </Text>
        ) : null}
      </View>
      {subtitle ? (
        <Text
          style={[T.subtitle, styles.sub, { color: colors.textMuted }]}
          maxFontSizeMultiplier={TITLE_SCALE}
        >
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: PAD, marginBottom: 14 },
  row: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 },
  title: { ...FONTS.semibold, fontSize: 26, lineHeight: 32, flexShrink: 1 },
  sub: { marginTop: 4 },
});
