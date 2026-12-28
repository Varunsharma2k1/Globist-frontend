import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { LogOut, Link2Off, Trash2 } from 'lucide-react-native';
import Header from '../../../components/Header';
import { confirmDialog } from '../../../components/ConfirmDialog';
import { useTheme } from '../../../hooks/useTheme';
import { useChat } from '../../../hooks/useChat';
import { useOpenProfile } from '../../../hooks/useOpenProfile';
import { FONTS, SPACING } from '../../../theme';
import { leavePlan, archivePlan } from '../../../api/plans';
import { usePlan } from '../../plans/hooks/usePlan';
import { usePlanActions } from '../../plans/hooks/usePlanActions';
import EmptyNote from '../../regionHub/components/EmptyNote';
import { useGroupAdmin } from '../hooks/useGroupAdmin';
import {
  GroupHero,
  memberWord,
  InfoCard,
  InviteRow,
  MemberRow,
  ActionRow,
  MemberRowsSkeleton,
} from '../components/GroupInfoRows';
import MemberActionsSheet from '../components/group/MemberActionsSheet';
import GroupSettingsCard from '../components/group/GroupSettingsCard';
import RequestsCard from '../components/group/RequestsCard';
import ChoiceSheet from '../components/group/ChoiceSheet';
import EditGroupSheet from '../components/group/EditGroupSheet';
import { sortMembers } from '../components/group/roles';

const SETTING_COPY = {
  editInfo: { title: 'Edit group info', hint: 'Who can change the group’s name and description' },
  sendMessages: { title: 'Send messages', hint: 'Who can send messages in this group' },
  addMembers: { title: 'Add members', hint: 'Who can share invite links to this group' },
};
const WHO_OPTIONS = [
  { value: 'all', label: 'All members' },
  { value: 'admins', label: 'Only admins' },
];

function showError(e) {
  confirmDialog({
    title: 'Something went wrong',
    message: e?.response?.data?.message || 'Please try again.',
    confirmLabel: 'OK',
    cancelLabel: null,
  });
}

/**
 * Group info, WhatsApp-style. Everyone sees the group (name, description,
 * members with their "Group admin" tags) and can tap a member to message
 * them or see their profile, invite people (if allowed) and exit.
 *
 * Admins also get:
 *  - make / dismiss admins and remove people (from a member's options)
 *  - pending join requests to approve or decline
 *  - group settings: edit info, send messages, add members (all / admins
 *    only) and "approve new members"
 *  - reset the invite link
 * The creator can delete the group. The server checks every permission.
 *
 * Params: { planId, title?, memberCount? } (title/count fill in while loading).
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
  const admin = useGroupAdmin(planId, reload);
  const [refreshing, setRefreshing] = useState(false);
  const [picked, setPicked] = useState(null); // member whose options are open
  const [choiceKey, setChoiceKey] = useState(null); // setting being chosen
  const [editing, setEditing] = useState(false);

  const members = useMemo(() => (plan ? sortMembers(plan.members, myId) : []), [plan, myId]);
  const amAdmin = Boolean(plan?.isAdmin);
  const title = plan?.title || titleParam || 'Group';
  const count = plan ? plan.members.length : countParam;

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  // Close the sheet first, then act (dialogs never stack on a sliding sheet).
  const fromSheet = (fn) => (m) => {
    setPicked(null);
    setTimeout(() => fn(m), 300);
  };

  const exitGroup = async () => {
    const alone = plan && plan.members.length <= 1;
    if (alone) {
      confirmDialog({
        title: 'You’re the only one here',
        message: 'Delete the group instead, or invite someone first.',
        confirmLabel: 'OK',
        cancelLabel: null,
      });
      return;
    }
    const ok = await confirmDialog({
      title: `Exit ${title}?`,
      message: plan?.isOwner
        ? 'You’ll leave the chat and the trip plan. Another admin (or the longest-standing member) becomes the group’s admin.'
        : 'You’ll leave this group chat and the trip plan. A friend can invite you back.',
      confirmLabel: 'Exit group',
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

  const deleteGroup = async () => {
    const ok = await confirmDialog({
      title: `Delete ${title}?`,
      message: 'The group and its plan close for everyone, and invite links stop working.',
      confirmLabel: 'Delete group',
    });
    if (!ok) return;
    try {
      await archivePlan(planId);
      chat.refresh();
      navigation.pop(2);
    } catch (e) {
      showError(e);
    }
  };

  if (gone) {
    return (
      <View style={styles.container}>
        <Header title="Group info" onBack={navigation.goBack} />
        <EmptyNote text="This group isn’t available. It may have been deleted, or you’re no longer a member." />
      </View>
    );
  }

  const choice = choiceKey
    ? { ...SETTING_COPY[choiceKey], value: plan?.settings?.[choiceKey], options: WHO_OPTIONS }
    : null;

  return (
    <View style={styles.container}>
      <Header title="Group info" onBack={navigation.goBack} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <GroupHero
          title={title}
          count={count}
          description={plan?.description}
          onEdit={plan?.can?.editInfo ? () => setEditing(true) : undefined}
        />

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
            {amAdmin && plan.requests?.length ? (
              <>
                <Text style={styles.sectionTitle}>Waiting to join · {plan.requests.length}</Text>
                <RequestsCard
                  requests={plan.requests}
                  busyId={admin.busyId}
                  onApprove={admin.approve}
                  onDecline={admin.decline}
                  onOpen={(r) => openProfile({ _id: r._id, name: r.name, avatar: r.avatar })}
                />
              </>
            ) : null}

            <Text style={styles.sectionTitle}>
              {count} {memberWord(count)}
            </Text>
            <InfoCard>
              {plan.can?.addMembers ? (
                <InviteRow
                  onPress={actions.invite}
                  full={plan.members.length >= plan.limits.members}
                  limit={plan.limits.members}
                />
              ) : null}
              {members.map((m) => (
                <MemberRow
                  key={String(m._id)}
                  member={m}
                  isMe={String(m._id) === myId}
                  busy={admin.busyId === String(m._id)}
                  onPress={() => setPicked(m)}
                />
              ))}
            </InfoCard>
            {!plan.can?.addMembers ? (
              <Text style={styles.footnote}>Only admins can add members to this group.</Text>
            ) : null}

            {amAdmin ? (
              <>
                <Text style={styles.sectionTitle}>Group settings</Text>
                <GroupSettingsCard
                  settings={plan.settings}
                  busy={admin.savingSettings}
                  onChoose={setChoiceKey}
                  onToggleApproval={(v) => admin.saveSettings({ approveMembers: v })}
                />
                <InfoCard style={styles.cardGap}>
                  <ActionRow
                    icon={Link2Off}
                    label="Reset invite link"
                    hint="Links you’ve shared stop working"
                    onPress={admin.resetLink}
                  />
                </InfoCard>
              </>
            ) : null}

            <InfoCard style={styles.cardGap}>
              <ActionRow icon={LogOut} label="Exit group" onPress={exitGroup} danger />
              {plan.isOwner ? (
                <ActionRow icon={Trash2} label="Delete group" onPress={deleteGroup} danger />
              ) : null}
            </InfoCard>
          </>
        ) : null}
      </ScrollView>

      <MemberActionsSheet
        member={picked}
        amAdmin={amAdmin}
        isMe={picked ? String(picked._id) === myId : false}
        onClose={() => setPicked(null)}
        onMessage={fromSheet((m) =>
          navigation.push('ChatThread', { userId: m._id, title: m.name })
        )}
        onProfile={fromSheet((m) => openProfile({ _id: m._id, name: m.name, avatar: m.avatar }))}
        onMakeAdmin={fromSheet(admin.makeAdmin)}
        onDismissAdmin={fromSheet(admin.dismissAdmin)}
        onRemove={fromSheet(admin.remove)}
      />
      <ChoiceSheet
        choice={choice}
        onClose={() => setChoiceKey(null)}
        onPick={(value) => {
          const key = choiceKey;
          setChoiceKey(null);
          if (plan?.settings?.[key] !== value) admin.saveSettings({ [key]: value });
        }}
      />
      <EditGroupSheet
        visible={editing}
        title={plan?.title}
        description={plan?.description}
        onClose={() => setEditing(false)}
        onSave={async (info) => {
          await admin.saveInfo(info);
          setEditing(false);
        }}
      />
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
      marginTop: SPACING.lg,
      marginBottom: SPACING.sm,
      marginLeft: SPACING.xs,
    },
    footnote: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 17,
      color: colors.textMuted,
      marginTop: SPACING.sm,
      marginLeft: SPACING.xs,
    },
    cardGap: { marginTop: SPACING.lg },
    errorBox: { alignItems: 'center', paddingVertical: SPACING.lg, gap: SPACING.sm },
    errorText: { ...FONTS.body, fontSize: 14, color: colors.textMuted },
    retry: { ...FONTS.semibold, fontSize: 14, color: colors.ink },
  });
}
