import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import FadeIn from '../../../components/FadeIn';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';
import { sectionTitle } from '../utils/hubStyle';

/**
 * One hub section: title, optional subtitle, optional "See all" action.
 * `bleed` lets horizontal rails run edge to edge under a padded title.
 */
export default function HubSection({ title, subtitle, action, onAction, bleed, children, style }) {
  const { colors } = useTheme();
  return (
    <FadeIn style={[styles.section, style]}>
      <View style={styles.header}>
        <View style={styles.titles}>
          <Text style={[sectionTitle, { color: colors.heading }]} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>{subtitle}</Text>
          ) : null}
        </View>
        {onAction ? (
          <Pressable
            onPress={onAction}
            hitSlop={10}
            style={({ pressed }) => [styles.action, pressed && { opacity: 0.5 }]}
            accessibilityRole="button"
          >
            <Text style={[styles.actionText, { color: colors.textMuted }]}>
              {action || 'See all'}
            </Text>
            <ChevronRight size={15} color={colors.textMuted} strokeWidth={2.2} />
          </Pressable>
        ) : null}
      </View>
      <View style={bleed ? null : styles.body}>{children}</View>
    </FadeIn>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: SPACING.xl },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md + 4,
    marginBottom: SPACING.md - 4,
  },
  titles: { flex: 1, paddingRight: SPACING.sm },
  subtitle: { ...FONTS.body, fontSize: 13, marginTop: 2 },
  action: { flexDirection: 'row', alignItems: 'center', paddingBottom: 4 },
  actionText: { ...FONTS.semibold, fontSize: 14, marginRight: 1 },
  body: { paddingHorizontal: SPACING.md + 4 },
});
