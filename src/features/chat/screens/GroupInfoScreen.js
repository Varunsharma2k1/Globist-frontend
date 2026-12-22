import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { LogOut } from 'lucide-react-native';
import Header from '../../../components/Header';
import { confirmDialog } from '../../../components/ConfirmDialog';
import { useTheme } from '../../../hooks/useTheme';
import { useChat } from '../../../hooks/useChat';
import { useOpenProfile } from '../../../hooks/useOpenProfile';
import { FONTS, SPACING } from '../../../theme';
import { leavePlan, removePlanMember } from '../../../api/plans';
import { usePlan } from '../../plans/hooks/usePlan';
import { usePlanActions } from '../../plans/hooks/usePlanActions';
import EmptyNote from '../../regionHub/components/EmptyNote';
import {
  GroupHero,
  memberWord,
  InfoCard,
  InviteRow,
  MemberRow,
  ActionRow,
  MemberRowsSkeleton,
} from '../components/GroupInfoRows';

/**
 * WhatsApp-style order: you first, then the group admin (the plan's owner),
 * then everyone else A–Z.
 */
function sortMembers(members, myId) {
  const rank = (m) => {
    if (String(m._id) === myId) return 0;
    if (m.role === 'owner') return 1;
    return 2;
  };
  return [...members].sort((a, b) => {
    const byRank = rank(a) - rank(b);
    if (byRank !== 0) return byRank;
    return (a.name || '').localeCompare(b.name || '');
  });
}

function showError(e) {
  confirmDialog({
    title: 'Something went wrong',
    message: e?.response?.data?.message || 'Please try again.',
    confirmLabel: 'OK',
    cancelLabel: null,
  });
}

/**
 * Group info for a group chat (opened by tapping the group's name in the
 * chat): the group, how many are in it, and every member. Tap a member to
 * see their profile. Invite more people by link, or leave the group. The admin can remove members.
 *
 * Every group chat belongs to a trip plan, so the members come from the
 * plan (usePlan keeps them live while this screen is open).
 *
 * Params: { planId, title?, memberCount? }. title and memberCount fill the
 * top of the screen while the member list loads.
 */
export default function GroupInfoScreen({ navigation, route }) {
  const { planId, title: titleParam, memberCount: countParam } = route.params || {};
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const chat = useChat();
  const myId = String(chat.userId || '');
  const openProfile = useOpenProfile();
  const { plan, error, gone, reload } = usePlan(planId);
  const actions = usePlanActions(navigation, plan, reload);
  const [refreshing, setRefreshing] = useState(false);

  const members = useMemo(() => (plan ? sortMembers(plan.members, myId) : []), [plan, myId]);

  // Until the plan arrives, show what the chat already knew.
  const title = plan?.title || titleParam || 'Group';
  let count = countParam;
  if (plan) count = plan.members.length;

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const removeMember = async (member) => {
    const name = member.name || 'this member';
    const ok = await confirmDialog({
      title: `Remove ${name}?`,
      message: `${name} will leave this group chat and the trip plan.`,
      confirmLabel: 'Remove',
    });
    if (!ok) return;
    try {
      await removePlanMember(planId, member._id);
      reload();
    } catch (e) {
      showError(e);
    }
  };

  const leaveGroup = async () => {
    const ok = await confirmDialog({
      title: `Leave ${title}?`,
      message: 'You’ll leave this group chat and the trip plan. A friend can invite you back.',
      confirmLabel: 'Leave',
    });
    if (!ok) return;
    try {
      await leavePlan(planId);
      chat.refresh(); // drop the group from the Chats list
      navigation.pop(2); // close Group info and the chat behind it
    } catch (e) {
      showError(e);
    }
  };

  if (gone) {
    return (
      <View style={styles.container}>
        <Header title="Group info" onBack={navigation.goBack} />
        <EmptyNote text="This group isn’t available. It may have been archived, or you’re no longer a member." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header title="Group info" onBack={navigation.goBack} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <GroupHero title={title} count={count} />

        {error && !plan ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>Couldn’t load the members.</Text>
            <Pressable onPress={reload} hitSlop={8} accessibilityRole="button">
              <Text style={styles.retry}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {!plan && !error ? <MemberRowsSkeleton count={count || 3} /> : null}

        {plan ? (
          <>
            <Text style={styles.sectionTitle}>
              {count} {memberWord(count)}
            </Text>
            <InfoCard>
              <InviteRow
                onPress={actions.invite}
                full={plan.members.length >= plan.limits.members}
                limit={plan.limits.members}
              />
              {members.map((m) => {
                const isMe = String(m._id) === myId;
                let onRemove; // only the admin can remove, and never themselves
                if (plan.isOwner && !isMe) onRemove = () => removeMember(m);
                return (
                  <MemberRow
                    key={String(m._id)}
                    member={m}
                    isMe={isMe}
                    onPress={() => openProfile({ _id: m._id, name: m.name, avatar: m.avatar })}
                    onRemove={onRemove}
                  />
                );
              })}
            </InfoCard>

            {/* The admin can't leave: they archive the plan instead, from the plan's menu. */}
            {!plan.isOwner ? (
              <InfoCard style={styles.cardGap}>
                <ActionRow icon={LogOut} label="Leave group" onPress={leaveGroup} />
              </InfoCard>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    content: { padding: SPACING.md, paddingBottom: SPACING.xxl },
    sectionTitle: {
      ...FONTS.semibold,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      marginTop: SPACING.sm,
      marginBottom: SPACING.sm,
      marginLeft: SPACING.xs,
    },
    cardGap: { marginTop: SPACING.lg },
    errorBox: { alignItems: 'center', paddingVertical: SPACING.lg, gap: SPACING.sm },
    errorText: { ...FONTS.body, fontSize: 14, color: colors.textMuted },
    retry: { ...FONTS.semibold, fontSize: 14, color: colors.ink },
  });
}
