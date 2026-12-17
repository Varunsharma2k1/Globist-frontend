import React from 'react';
import { View, Text, ScrollView, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { MoreHorizontal } from 'lucide-react-native';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import FadeIn from '../../../components/FadeIn';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';
import { TYPE } from '../../../theme/typography';
import { usePlan } from '../hooks/usePlan';
import { usePlanActions } from '../hooks/usePlanActions';
import { MemberStack, PlanActions, DecidedBanner, VoteButton } from '../components/PlanParts';
import PlanPollCard from '../components/PlanPollCard';
import PackageRow from '../../regionHub/components/PackageRow';
import EmptyNote from '../../regionHub/components/EmptyNote';
import { HubError } from '../../regionHub/components/HubSkeleton';

/**
 * One group plan: members, invite, group chat, the shortlist with votes
 * (most votes first) and, once the owner decides, a "Book now" banner.
 * Live: friends' votes and additions appear via the plan's socket room.
 * Params: { planId }.
 */
export default function PlanScreen({ navigation, route }) {
  const { planId } = route.params || {};
  const { colors } = useTheme();
  const { plan, error, gone, reload, vote } = usePlan(planId);
  const actions = usePlanActions(navigation, plan, reload);
  const [refreshing, setRefreshing] = React.useState(false);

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
              <MemberStack members={plan.members} />
            </View>
            <PlanActions
              onInvite={actions.invite}
              onChat={actions.chat}
              full={plan.members.length >= plan.limits.members}
            />
            {decidedItem ? (
              <DecidedBanner
                item={decidedItem}
                isOwner={plan.isOwner}
                onUndo={actions.undecide}
                onBook={() => actions.openTrip(decidedItem.trip)}
              />
            ) : null}
            <PlanPollCard plan={plan} items={items} onChanged={reload} />
            <Text style={[styles.section, { color: colors.heading }]}>
              Shortlist{items.length ? ` · ${items.length}` : ''}
            </Text>
            {items.length ? (
              <Text style={[styles.hint, { color: colors.textMuted }]}>
                Vote for the trips you like. Long-press a trip for more.
              </Text>
            ) : null}
            {items.map((item) => (
              <Pressable
                key={item._id}
                onLongPress={() => actions.itemMenu(item)}
                delayLongPress={300}
              >
                <PackageRow
                  trip={item.trip}
                  onPress={actions.openTrip}
                  right={<VoteButton item={item} onPress={() => vote(item)} />}
                />
                {item.addedBy?.name ? (
                  <Text style={[styles.addedBy, { color: colors.textMuted }]}>
                    Added by {item.addedBy.name}
                  </Text>
                ) : null}
              </Pressable>
            ))}
            {!items.length ? (
              <EmptyNote text="Nothing shortlisted yet. Plan a trip from a region page and tap + to add it here." />
            ) : null}
          </FadeIn>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { padding: SPACING.md + 4, paddingBottom: SPACING.xxl },
  gap: { marginTop: SPACING.md },
  region: { ...FONTS.semibold, fontSize: 14, marginTop: 2 },
  membersRow: { marginTop: SPACING.md },
  section: { ...FONTS.heading, fontSize: 18, marginTop: SPACING.xl },
  hint: { ...FONTS.body, fontSize: 13, marginTop: 2, marginBottom: SPACING.xs },
  addedBy: {
    ...FONTS.body,
    fontSize: 12,
    marginLeft: 88 + SPACING.md - 2,
    marginTop: -6,
    marginBottom: 4,
  },
});
