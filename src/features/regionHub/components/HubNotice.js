import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import FadeIn from '../../../components/FadeIn';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';

/**
 * A quiet card inside the hub: "launching soon", "putting the guide
 * together", "share a tape from here". Optional icon, busy spinner and CTA.
 */
export default function HubNotice({ icon: Icon, busy, title, body, cta, onPress }) {
  const { colors } = useTheme();
  return (
    <FadeIn style={styles.outer}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.divider }]}>
        <View style={styles.head}>
          {busy ? (
            <ActivityIndicator size="small" color={colors.textMuted} />
          ) : Icon ? (
            <Icon size={18} color={colors.heading} strokeWidth={2.1} />
          ) : null}
          <Text style={[styles.title, { color: colors.heading }]}>{title}</Text>
        </View>
        {body ? <Text style={[styles.body, { color: colors.textMuted }]}>{body}</Text> : null}
        {cta && onPress ? (
          <PressableScale
            onPress={onPress}
            style={[styles.cta, { backgroundColor: colors.ink }]}
            scaleTo={0.97}
            accessibilityRole="button"
          >
            <Text style={[styles.ctaText, { color: colors.inkContrast }]}>{cta}</Text>
            <ArrowRight size={16} color={colors.inkContrast} />
          </PressableScale>
        ) : null}
      </View>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  outer: { marginTop: SPACING.xl, paddingHorizontal: SPACING.md + 4 },
  card: { borderRadius: RADIUS.lg, borderWidth: StyleSheet.hairlineWidth, padding: SPACING.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { ...FONTS.semibold, fontSize: 16, flexShrink: 1 },
  body: { ...FONTS.body, fontSize: 14, lineHeight: 20, marginTop: 6 },
  cta: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: SPACING.md,
    paddingHorizontal: 16,
    height: 40,
    borderRadius: RADIUS.pill,
  },
  ctaText: { ...FONTS.semibold, fontSize: 14 },
});
