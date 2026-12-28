import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MessageCircle, User, ShieldCheck, ShieldOff, UserMinus } from 'lucide-react-native';
import BottomSheet, { useHeldValue } from '../../../../components/BottomSheet';
import Avatar from '../../../../components/Avatar';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../../theme';
import { roleLabel } from './roles';

/**
 * Tap a member on Group info (WhatsApp-style): message them, see their
 * profile, and, for admins, make or dismiss them as admin or remove them.
 * The group's creator can't be dismissed or removed.
 */
export default function MemberActionsSheet({
  member,
  amAdmin,
  isMe,
  onClose,
  onMessage,
  onProfile,
  onMakeAdmin,
  onDismissAdmin,
  onRemove,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const m = useHeldValue(member) || {};
  const first = (m.name || 'member').split(' ')[0];
  const manage = amAdmin && !isMe && m.role !== 'owner';

  const row = (Icon, label, onPress, danger) => (
    <Pressable
      key={label}
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surfaceMuted }]}
    >
      <Icon size={20} color={danger ? colors.error : colors.ink} />
      <Text style={[styles.rowText, { color: danger ? colors.error : colors.ink }]}>{label}</Text>
    </Pressable>
  );

  return (
    <BottomSheet visible={Boolean(member)} onClose={onClose} dragBody>
      <View style={styles.head}>
        <Avatar uri={m.avatar} size={44} />
        <View style={styles.headText}>
          <Text style={[styles.name, { color: colors.ink }]} numberOfLines={1}>
            {isMe ? 'You' : m.name}
          </Text>
          {roleLabel(m.role) ? (
            <Text style={[styles.role, { color: colors.textMuted }]}>{roleLabel(m.role)}</Text>
          ) : null}
        </View>
      </View>
      <View style={{ paddingBottom: insets.bottom + SPACING.sm }}>
        {!isMe ? row(MessageCircle, `Message ${first}`, () => onMessage(m)) : null}
        {row(User, isMe ? 'View your profile' : `View ${first}`, () => onProfile(m))}
        {manage && m.role === 'member'
          ? row(ShieldCheck, 'Make group admin', () => onMakeAdmin(m))
          : null}
        {manage && m.role === 'admin'
          ? row(ShieldOff, 'Dismiss as admin', () => onDismissAdmin(m))
          : null}
        {manage ? row(UserMinus, `Remove ${first}`, () => onRemove(m), true) : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  headText: { flex: 1 },
  name: { ...FONTS.semibold, fontSize: 16, lineHeight: 21 },
  role: { ...FONTS.body, fontSize: 13, lineHeight: 18 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    height: 52,
  },
  rowText: { ...FONTS.semibold, fontSize: 15 },
});
