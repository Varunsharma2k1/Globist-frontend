import React from 'react';
import { View, Text, ScrollView, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { MoreHorizontal, Plus } from 'lucide-react-native';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import FadeIn from '../../../components/FadeIn';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';
import { TYPE } from '../../../theme/typography';
import { usePlan } from '../hooks/usePlan';
import { usePlanActions } from '../hooks/usePlanActions';
import Animated, { FadeIn as FadeInAnim } from 'react-native-reanimated';
import { MemberStack, DecidedBanner } from '../components/PlanParts';
import PlanPollCard from '../components/PlanPollCard';
import PlanJourney, { planStage } from '../components/plan/PlanJourney';
import PlanChatCard from '../components/plan/PlanChatCard';
import ShortlistItem from '../components/plan/ShortlistItem';
import AddTripsSheet from '../components/plan/AddTripsSheet';
import { warmInviteLink } from '../planInviteLink';
import EmptyNote from '../../regionHub/components/EmptyNote';
import { HubError } from '../../regionHub/components/HubSkeleton';

/**
 * One group plan, made to feel alive:
 *  - the crew's faces with a "+" seat to invite more
 *  - the journey (Idea → Places → Vote → Book → Go) and what to do next
 *  - the group chat's latest message, unread count and "typing…", live
 *  - the shortlist: votes, voters' faces, a bar of who's in, the leader
 *  - "It's decided" fades in when the trip is picked
 * Live: friends' votes and additions appear via the plan's socket room.
 * Params: { planId }.
 */
export default function PlanScreen({ navigation, route }) {
  const { planId } = route.params || {};
  const { colors } = useTheme();
  const { plan, error, gone, reload, vote } = usePlan(planId);
  const actions = usePlanActions(navigation, plan, reload);
  const [refreshing, setRefreshing] = React.useState(false);
  const [adding, setAdding] = React.useState(false); // the Add trips sheet
  const [inviting, setInviting] = React.useState(false);
  const full = plan ? plan.members.length >= plan.limits.members : true;
  // Invites: everyone, or admins only (the group's "Add members" setting).
  const canInvite = Boolean(plan?.can?.addMembers ?? true);
  // Make the invite link while the plan is on screen, so "+" is instant.
  const planKey = plan?._id;
  React.useEffect(() => {
    if (planKey && !full && canInvite) warmInviteLink(planKey);
  }, [planKey, full, canInvite]);
  const invite = async () => {
    setInviting(true);
    try {
      await actions.invite();
    } finally {
      setInviting(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  if (gone) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Header title="Plan" onBack={navigation.goBack} />
        <EmptyNote text="This plan isn’t available. It may have been archived, or you’re no longer a member." />
      </View>
    );
  }

  const decidedItem = plan?.decided ? plan.items.find((i) => i._id === plan.decided.item) : null;
  const items = plan ? [...plan.items].sort((a, b) => b.voteCount - a.voteCount) : [];
  // A clear leader only: most votes, and more than the runner-up.
  const leaderId =
    items[0]?.voteCount > 0 && items[0].voteCount > (items[1]?.voteCount || 0)
      ? items[0]._id
      : null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title=""
        onBack={navigation.goBack}
        rightElement={
          plan ? (
            <Pressable onPress={actions.planMenu} hitSlop={10} accessibilityLabel="Plan options">
              <MoreHorizontal size={22} color={colors.ink} />
            </Pressable>
          ) : null
        }
      />
      {error && !plan ? (
        <HubError onRetry={reload} topInset={0} />
      ) : !plan ? (
        <View style={styles.pad}>
          <Skeleton width="70%" height={34} radius={8} />
          <Skeleton width="100%" height={46} style={styles.gap} />
          <Skeleton width="100%" height={104} style={styles.gap} />
          <Skeleton width="100%" height={104} style={styles.gap} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.pad}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <FadeIn>
            <Text style={[TYPE.hero, { color: colors.heading }]}>{plan.title}</Text>
            {plan.region ? (
              <Text style={[styles.region, { color: colors.textMuted }]}>{plan.region.name}</Text>
            ) : null}
            <View style={styles.membersRow}>
              <MemberStack
                members={plan.members}
                onOpenMembers={actions.groupInfo}
                onInvite={canInvite ? invite : undefined}
                inviting={inviting}
                full={full}
              />
            </View>
            {plan.isAdmin && plan.requests?.length ? (
              <Pressable
                onPress={actions.groupInfo}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.requests,
                  { backgroundColor: colors.plans.pillBg },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={[styles.requestsText, { color: colors.plans.pillText }]}>
                  {plan.requests.length === 1
                    ? `${plan.requests[0].name?.split(' ')[0] || 'Someone'} wants to join`
                    : `${plan.requests.length} people want to join`}
                </Text>
                <Text style={[styles.requestsCta, { color: colors.plans.pillText }]}>Review</Text>
              </Pressable>
            ) : null}
            <PlanJourney
              stage={planStage(plan)}
              action={
                planStage(plan) === 'idea' || planStage(plan) === 'places'
                  ? {
                      label: items.length ? 'Add more trips' : 'Add trips',
                      onPress: () => setAdding(true),
                    }
                  : null
              }
            />
            {decidedItem ? (
              <Animated.View entering={FadeInAnim.duration(220)}>
                <DecidedBanner
                  item={decidedItem}
                  isAdmin={plan.isAdmin}
                  onUndo={actions.undecide}
                  onBook={() => actions.openTrip(decidedItem.trip)}
                />
              </Animated.View>
            ) : null}
            <PlanChatCard plan={plan} onOpen={actions.chat} />
            <PlanPollCard plan={plan} items={items} onChanged={reload} />
            <View style={styles.sectionRow}>
              <Text style={[styles.section, { color: colors.heading }]}>
                Shortlist{items.length ? ` · ${items.length}` : ''}
              </Text>
              <Pressable
                onPress={() => setAdding(true)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Add trips to the shortlist"
                style={({ pressed }) => [
                  styles.addBtn,
                  { backgroundColor: colors.surfaceMuted },
                  pressed && { opacity: 0.7 },
                ]}
              >
                <Plus size={16} color={colors.ink} strokeWidth={2.4} />
                <Text style={[styles.addText, { color: colors.ink }]}>Add trips</Text>
              </Pressable>
            </View>
            {items.length ? (
              <Text style={[styles.hint, { color: colors.textMuted }]}>
                Tap 👍 on every trip you’d go on. Long-press a trip for more.
              </Text>
            ) : null}
            {items.map((item) => (
              <ShortlistItem
                key={item._id}
                item={item}
                members={plan.members}
                leading={item._id === leaderId}
                onVote={() => vote(item)}
                onOpen={actions.openTrip}
                onLongPress={() => actions.itemMenu(item)}
              />
            ))}
            {!items.length ? (
              <EmptyNote text="Nothing shortlisted yet. Tap Add trips to pick a few, then everyone votes." />
            ) : null}
          </FadeIn>
        </ScrollView>
      )}
      {plan ? (
        <AddTripsSheet
          visible={adding}
          plan={plan}
          onClose={() => setAdding(false)}
          onAdded={reload}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { padding: SPACING.md + 4, paddingBottom: SPACING.xxl },
  gap: { marginTop: SPACING.md },
  region: { ...FONTS.semibold, fontSize: 14, marginTop: 2 },
  membersRow: { marginTop: SPACING.md },
  section: { ...FONTS.heading, fontSize: 18 },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.xl,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 34,
    paddingHorizontal: 12,
    borderRadius: 17,
  },
  addText: { ...FONTS.semibold, fontSize: 13 },
  requests: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    height: 44,
    borderRadius: 12,
    marginTop: SPACING.md,
  },
  requestsText: { ...FONTS.semibold, fontSize: 14 },
  requestsCta: { ...FONTS.semibold, fontSize: 14, textDecorationLine: 'underline' },
  hint: { ...FONTS.body, fontSize: 13, marginTop: 2, marginBottom: SPACING.xs },
});
