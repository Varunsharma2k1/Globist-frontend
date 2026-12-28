import React from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Share2, LogOut, ShieldCheck } from 'lucide-react-native';
import BottomSheet from '../../../components/BottomSheet';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { compact, membersLabel } from '../utils/format';

/**
 * "…" on a community page: name, members and online, the full description,
 * the rules (numbered, exactly as the server sends them), then Share, Review
 * queue (moderators) and Leave (members). Scrolls when taller than the screen.
 */
export default function CommunityAboutSheet({
  visible,
  onClose,
  community,
  members,
  online,
  info,
  joined,
  onShare,
  onLeave,
  onOpenQueue,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const rules = info?.rules || [];
  const stats = [membersLabel(members), online > 0 ? `${compact(online)} online` : null];

  const row = ({ label, Icon, onPress, danger }) => (
    <Pressable
      key={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.surfaceMuted },
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Icon size={18} color={danger ? colors.error : colors.ink} />
      <Text style={[styles.rowText, { color: danger ? colors.error : colors.ink }]}>{label}</Text>
    </Pressable>
  );

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.body, { paddingBottom: SPACING.lg + insets.bottom }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.name, { color: colors.ink }]}>{community.name}</Text>
        <Text style={[styles.small, { color: colors.textMuted }]}>
          {stats.filter(Boolean).join(' · ')}
        </Text>
        {community.about ? (
          <Text style={[styles.about, { color: colors.text }]}>{community.about}</Text>
        ) : null}

        {rules.length ? (
          <View style={styles.section}>
            <Text style={[styles.heading, { color: colors.ink }]}>Rules</Text>
            {rules.map((rule, i) => (
              <View key={`${i}-${rule}`} style={styles.rule}>
                <Text style={[styles.ruleNo, { color: colors.textMuted }]}>{i + 1}.</Text>
                <Text style={[styles.ruleText, { color: colors.text }]}>{rule}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.actions}>
          {row({ label: 'Share community', Icon: Share2, onPress: onShare })}
          {info?.isModerator
            ? row({ label: 'Review queue', Icon: ShieldCheck, onPress: onOpenQueue })
            : null}
          {joined
            ? row({ label: 'Leave community', Icon: LogOut, onPress: onLeave, danger: true })
            : null}
        </View>
      </ScrollView>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  body: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
  name: { ...FONTS.bold, fontSize: 22, lineHeight: 28 },
  small: { ...FONTS.body, fontSize: 12, lineHeight: 16, marginTop: SPACING.xs },
  about: { ...FONTS.body, fontSize: 16, lineHeight: 23, marginTop: SPACING.md },
  section: { marginTop: SPACING.lg, gap: SPACING.sm },
  heading: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  rule: { flexDirection: 'row', gap: SPACING.sm },
  ruleNo: { ...FONTS.body, fontSize: 15, lineHeight: 21, minWidth: 18 },
  ruleText: { ...FONTS.body, fontSize: 15, lineHeight: 21, flex: 1 },
  actions: { marginTop: SPACING.lg, gap: SPACING.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 48,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
  },
  rowText: { ...FONTS.semibold, fontSize: 15, lineHeight: 20, flexShrink: 1 },
  pressed: { opacity: 0.7 },
});
