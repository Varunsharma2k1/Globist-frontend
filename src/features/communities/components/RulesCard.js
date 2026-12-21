import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { ScrollText, ChevronDown, ChevronUp, ShieldCheck } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

/**
 * The community's rules (from the server: GET /:slug/info), folded by
 * default; tap to open. Moderators also get a "Review queue" button, and a
 * banned viewer a short notice.
 */
export default function RulesCard({ info, onOpenQueue }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const [open, setOpen] = useState(false);
  if (!info?.rules?.length) return null;
  const Chevron = open ? ChevronUp : ChevronDown;

  return (
    <View style={styles.wrap}>
      {info.banned ? (
        <Text style={[styles.banned, { backgroundColor: colors.errorBg, color: colors.error }]}>
          A moderator has banned you from this community. You can still read, but not post or
          comment.
        </Text>
      ) : null}

      <Pressable
        style={styles.head}
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
      >
        <ScrollText size={16} color={colors.ink} />
        <Text style={styles.title}>Community rules</Text>
        <Chevron size={18} color={colors.textMuted} />
      </Pressable>
      {open
        ? info.rules.map((rule, i) => (
            <Text key={rule} style={styles.rule}>
              {i + 1}. {rule}
            </Text>
          ))
        : null}

      {info.isModerator ? (
        <Pressable style={styles.queue} onPress={onOpenQueue} accessibilityRole="button">
          <ShieldCheck size={16} color={colors.inkContrast} />
          <Text style={styles.queueText}>Review queue</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    wrap: {
      marginHorizontal: SPACING.lg,
      marginTop: SPACING.sm,
      padding: SPACING.md,
      borderRadius: RADIUS.md,
      backgroundColor: colors.surfaceMuted,
      gap: SPACING.sm,
    },
    banned: {
      ...FONTS.semibold,
      fontSize: 13,
      lineHeight: 18,
      padding: SPACING.sm,
      borderRadius: RADIUS.sm,
    },
    head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
    title: { flex: 1, ...FONTS.semibold, fontSize: 14, lineHeight: 19, color: colors.ink },
    rule: { ...FONTS.body, fontSize: 13, lineHeight: 19, color: colors.text },
    queue: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: SPACING.sm,
      paddingVertical: 10,
      borderRadius: RADIUS.pill,
      backgroundColor: colors.ink,
    },
    queueText: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: colors.inkContrast },
  });
}
