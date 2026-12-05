import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { MessageCircle, UserPlus, ChevronRight, PartyPopper, ThumbsUp } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { rupees } from '../../regionHub/utils/hubStyle';

/** Overlapping member faces + count. */
export function MemberStack({ members, max = 5 }) {
  const { colors } = useTheme();
  const shown = members.slice(0, max);
  return (
    <View style={styles.stack}>
      {shown.map((m, i) => (
        <View
          key={m._id}
          style={[
            styles.face,
            {
              marginLeft: i ? -10 : 0,
              borderColor: colors.background,
              backgroundColor: colors.surfaceMuted,
            },
          ]}
        >
          {m.avatar ? (
            <Image source={m.avatar} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <Text style={[styles.initial, { color: colors.ink }]}>{(m.name || '?')[0]}</Text>
          )}
        </View>
      ))}
      <Text style={[styles.count, { color: colors.textMuted }]}>
        {members.length} {members.length === 1 ? 'member' : 'members'}
      </Text>
    </View>
  );
}

/** Invite + group chat, side by side. */
export function PlanActions({ onInvite, onChat, full }) {
  const { colors } = useTheme();
  const btn = (Icon, label, onPress, disabled) => (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.action,
        { backgroundColor: colors.surfaceMuted, opacity: disabled ? 0.45 : pressed ? 0.7 : 1 },
      ]}
      accessibilityRole="button"
    >
      <Icon size={18} color={colors.ink} strokeWidth={2.2} />
      <Text style={[styles.actionText, { color: colors.ink }]}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={styles.actions}>
      {btn(UserPlus, full ? 'Group full' : 'Invite friends', onInvite, full)}
      {btn(MessageCircle, 'Group chat', onChat)}
    </View>
  );
}

/** "It's decided" with Book now. */
export function DecidedBanner({ item, onBook, isOwner, onUndo }) {
  const { colors } = useTheme();
  if (!item?.trip) return null;
  return (
    <View style={[styles.banner, { backgroundColor: colors.ink }]}>
      <View style={styles.bannerTop}>
        <PartyPopper size={18} color={colors.inkContrast} />
        <Text style={[styles.bannerLabel, { color: colors.inkContrast }]}>It’s decided</Text>
        {isOwner ? (
          <Pressable onPress={onUndo} hitSlop={8} style={styles.undo}>
            <Text style={[styles.undoText, { color: colors.inkContrast }]}>Change</Text>
          </Pressable>
        ) : null}
      </View>
      <Text style={[styles.bannerTitle, { color: colors.inkContrast }]} numberOfLines={2}>
        {item.trip.title}
      </Text>
      <Text style={[styles.bannerMeta, { color: colors.inkContrast }]}>
        {rupees(item.trip.price)} per person · each person books their own seat
      </Text>
      <Pressable
        onPress={onBook}
        style={({ pressed }) => [
          styles.book,
          { backgroundColor: colors.inkContrast },
          pressed && { opacity: 0.85 },
        ]}
        accessibilityRole="button"
      >
        <Text style={[styles.bookText, { color: colors.ink }]}>Book now</Text>
        <ChevronRight size={18} color={colors.ink} />
      </Pressable>
    </View>
  );
}

/** Vote pill: filled when it has my vote. */
export function VoteButton({ item, onPress }) {
  const { colors } = useTheme();
  const on = item.myVote;
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={`${on ? 'Remove vote' : 'Vote'}, ${item.voteCount} votes`}
      style={({ pressed }) => [
        styles.vote,
        on
          ? { backgroundColor: colors.ink, borderColor: colors.ink }
          : { borderColor: colors.divider },
        pressed && { transform: [{ scale: 0.95 }] },
      ]}
    >
      <ThumbsUp
        size={15}
        color={on ? colors.inkContrast : colors.ink}
        fill={on ? colors.inkContrast : 'transparent'}
        strokeWidth={2.2}
      />
      <Text style={[styles.voteText, { color: on ? colors.inkContrast : colors.ink }]}>
        {item.voteCount}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stack: { flexDirection: 'row', alignItems: 'center' },
  face: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  initial: { ...FONTS.heading, fontSize: 12 },
  count: { ...FONTS.semibold, fontSize: 13, marginLeft: SPACING.sm },
  actions: { flexDirection: 'row', gap: 10, marginTop: SPACING.md },
  action: {
    flex: 1,
    height: 46,
    borderRadius: RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionText: { ...FONTS.semibold, fontSize: 14 },
  banner: { borderRadius: RADIUS.lg, padding: SPACING.lg - 4, marginTop: SPACING.lg },
  bannerTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bannerLabel: {
    ...FONTS.semibold,
    fontSize: 13,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    flex: 1,
  },
  undo: { paddingHorizontal: 6 },
  undoText: { ...FONTS.semibold, fontSize: 13, opacity: 0.75 },
  bannerTitle: { ...FONTS.heading, fontSize: 19, lineHeight: 24, marginTop: SPACING.sm },
  bannerMeta: { ...FONTS.body, fontSize: 13, opacity: 0.75, marginTop: 4 },
  book: {
    marginTop: SPACING.md,
    height: 46,
    borderRadius: RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  bookText: { ...FONTS.semibold, fontSize: 15 },
  vote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignSelf: 'center',
    marginLeft: SPACING.sm,
  },
  voteText: { ...FONTS.semibold, fontSize: 14 },
});
