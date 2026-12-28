import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';

/**
 * Stands in for a section that has nothing yet, so every place shows the same
 * sections: a "COMING SOON" tag, one line on what will be here, optional CTA.
 * Goes inside a HubSection (which gives the title).
 */
export default function SoonCard({ icon: Icon, text, cta, onPress, inset }) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        inset && styles.inset,
        {
          borderColor: colors.divider,
          // No grey block on black in dark mode: just the dashed outline.
          backgroundColor: colors.mode === 'dark' ? 'transparent' : colors.surfaceMuted,
        },
      ]}
    >
      <View style={styles.head}>
        {Icon ? <Icon size={16} color={colors.textMuted} strokeWidth={2} /> : null}
        <Text style={[styles.tag, { color: colors.textMuted, borderColor: colors.divider }]}>
          COMING SOON
        </Text>
      </View>
      <Text style={[styles.text, { color: colors.text }]}>{text}</Text>
      {cta && onPress ? (
        <PressableScale
          onPress={onPress}
          style={[styles.cta, { backgroundColor: colors.ink }]}
          scaleTo={0.97}
          accessibilityRole="button"
        >
          <Text style={[styles.ctaText, { color: colors.inkContrast }]}>{cta}</Text>
          <ArrowRight size={15} color={colors.inkContrast} />
        </PressableScale>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.sm,
  },
  // For sections drawn edge to edge (`bleed`): pad like the others.
  inset: { marginHorizontal: SPACING.md + 4 },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  tag: {
    ...FONTS.semibold,
    fontSize: 11,
    letterSpacing: 0.8,
    borderWidth: 1,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    overflow: 'hidden',
  },
  text: { ...FONTS.body, fontSize: 14, lineHeight: 20 },
  cta: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    alignItems: 'center',
    gap: 6,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    paddingVertical: 8,
    marginTop: 2,
  },
  ctaText: { ...FONTS.semibold, fontSize: 13 },
});
