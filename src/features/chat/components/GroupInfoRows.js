import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Users, UserPlus, Pencil } from 'lucide-react-native';
import Avatar from '../../../components/Avatar';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';

/**
 * The rows of the Group info screen (GroupInfoScreen): one card of rows,
 * each row an icon or face on the left and text beside it.
 */

const AVATAR = 44;

export const memberWord = (n) => (n === 1 ? 'member' : 'members');

/**
 * Top of Group info: group picture, name, "Group · 5 members" and the
 * description. `onEdit` (whoever may edit the group info) adds an edit pencil.
 */
export function GroupHero({ title, count, description, onEdit }) {
  const { colors } = useTheme();
  return (
    <View style={styles.hero}>
      <View style={[styles.groupPic, { backgroundColor: colors.surfaceMuted }]}>
        <Users size={40} color={colors.ink} strokeWidth={1.8} />
      </View>
      <Text style={[styles.groupName, { color: colors.heading }]} numberOfLines={2}>
        {title}
      </Text>
      {count ? (
        <Text style={[styles.groupMeta, { color: colors.textMuted }]}>
          Group · {count} {memberWord(count)}
        </Text>
      ) : null}
      {description ? (
        <Text style={[styles.desc, { color: colors.ink }]}>{description}</Text>
      ) : onEdit ? (
        <Text
          style={[styles.desc, { color: colors.textMuted }]}
          onPress={onEdit}
          suppressHighlighting
        >
          Add a group description
        </Text>
      ) : null}
      {onEdit ? (
        <Pressable
          onPress={onEdit}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Edit group name and description"
          style={[styles.edit, { backgroundColor: colors.surfaceMuted }]}
        >
          <Pencil size={14} color={colors.ink} />
          <Text style={[styles.editText, { color: colors.ink }]}>Edit</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** White rounded card the rows sit in. */
export function InfoCard({ children, style }) {
  const { colors } = useTheme();
  return <View style={[styles.card, { backgroundColor: colors.surface }, style]}>{children}</View>;
}

/** A tappable row that greys a little while pressed. */
function Row({ onPress, disabled, accessibilityLabel, children }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.row,
        disabled && styles.disabled,
        pressed && { backgroundColor: colors.surfaceMuted },
      ]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      {children}
    </Pressable>
  );
}

/** "Invite via link", first in the member list (like WhatsApp's "Add members"). */
export function InviteRow({ onPress, full, limit }) {
  const { colors } = useTheme();
  let hint = 'Share a link to add friends';
  if (full) hint = `Group is full (${limit} max)`;
  return (
    <Row onPress={onPress} disabled={full}>
      <View style={[styles.iconCircle, { backgroundColor: colors.ink }]}>
        <UserPlus size={20} color={colors.inkContrast} strokeWidth={2.2} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.name, { color: colors.ink }]}>Invite via link</Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>{hint}</Text>
      </View>
    </Row>
  );
}

/**
 * One member: face, name ("You" for yourself) and a "Group admin" tag for
 * admins (the creator included). Tap opens their options.
 */
export function MemberRow({ member, isMe, onPress, busy }) {
  const { colors } = useTheme();
  const isAdmin = member.role === 'owner' || member.role === 'admin';
  const name = isMe ? 'You' : member.name || 'Traveler';
  let label = name;
  if (isAdmin) label = `${name}, group admin`;

  return (
    <Row onPress={onPress} disabled={busy} accessibilityLabel={label}>
      <Avatar uri={member.avatar} size={AVATAR} />
      <Text style={[styles.name, styles.text, { color: colors.ink }]} numberOfLines={1}>
        {name}
      </Text>
      {isAdmin ? (
        // Outline only, in the ink colour (no colour fill).
        <View style={[styles.badge, { borderColor: colors.ink }]}>
          <Text style={[styles.badgeText, { color: colors.ink }]}>Group admin</Text>
        </View>
      ) : null}
    </Row>
  );
}

/** A plain row: icon and label (red for `danger`), with an optional hint. */
export function ActionRow({ icon: Icon, label, hint, onPress, danger, disabled }) {
  const { colors } = useTheme();
  const tone = danger ? colors.error : colors.ink;
  return (
    <Row onPress={onPress} disabled={disabled}>
      <Icon size={20} color={tone} strokeWidth={2} />
      <View style={styles.text}>
        <Text style={[styles.name, { color: tone }]}>{label}</Text>
        {hint ? <Text style={[styles.sub, { color: colors.textMuted }]}>{hint}</Text> : null}
      </View>
    </Row>
  );
}

/** Grey placeholder rows while the members load. */
export function MemberRowsSkeleton({ count = 3 }) {
  const rows = [];
  for (let i = 0; i < count; i += 1) {
    rows.push(
      <View key={i} style={styles.row}>
        <Skeleton width={AVATAR} height={AVATAR} radius={AVATAR / 2} />
        <Skeleton width="55%" height={16} radius={6} />
      </View>
    );
  }
  return <InfoCard>{rows}</InfoCard>;
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', paddingVertical: SPACING.lg },
  groupPic: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupName: {
    ...FONTS.heading,
    fontSize: 22,
    lineHeight: 28,
    textAlign: 'center',
    marginTop: SPACING.md,
  },
  groupMeta: { ...FONTS.body, fontSize: 14, lineHeight: 19, marginTop: 2 },
  card: { borderRadius: 16, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    minHeight: 60,
  },
  disabled: { opacity: 0.45 },
  text: { flex: 1 },
  iconCircle: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { ...FONTS.semibold, fontSize: 15, lineHeight: 20 },
  sub: { ...FONTS.body, fontSize: 13, lineHeight: 18, marginTop: 1 },
  badge: { borderWidth: 1, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 1 },
  badgeText: { ...FONTS.semibold, fontSize: 11, lineHeight: 15 },
  desc: {
    ...FONTS.body,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  edit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    marginTop: SPACING.sm + 2,
  },
  editText: { ...FONTS.semibold, fontSize: 13 },
});
