import React, { useCallback, useState } from 'react';
import { View, Text, Alert, RefreshControl, ActivityIndicator, StyleSheet } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../hooks/useTheme';
import { createPlan } from '../../../api/plans';
import { HubError } from '../../regionHub/components/HubSkeleton';
import StartPlanSheet from '../../home/components/sheets/StartPlanSheet';
import { PAD, GAP, T } from '../../home/components/sections/layout';
import { useMyPlans } from '../hooks/useMyPlans';
import { sharePlanInvite } from '../sharePlanInvite';
import PlansHeader from '../components/myPlans/PlansHeader';
import LiveVoteBanner from '../components/myPlans/LiveVoteBanner';
import CrewNudgeCard from '../components/myPlans/CrewNudgeCard';
import PlanRow from '../components/myPlans/PlanRow';
import NewPlanFab from '../components/myPlans/NewPlanFab';
import { PlanRowSkeletons, EmptyPlans, OfflinePill } from '../components/myPlans/PlansStates';
import { MAX_SCALE } from '../components/myPlans/stages';

/**
 * My plans: a chat-style inbox of every crew I'm in, with each plan's trip
 * trail (Idea -> Places -> Vote -> Book -> Go), a live vote to answer, and a
 * nudge to invite friends into a plan that's only me. Live while focused.
 */
export default function MyPlansScreen({ navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const m = useMyPlans();
  const [sheet, setSheet] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // FAB hides while scrolling down, comes back on the way up.
  const hidden = useSharedValue(false);
  const lastY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    const y = e.contentOffset.y;
    const dy = y - lastY.value;
    if (y < 40 || dy < -6) hidden.value = false;
    else if (dy > 6) hidden.value = true;
    lastY.value = y;
  });

  const openPlan = useCallback((planId) => navigation.push('Plan', { planId }), [navigation]);
  const onRefresh = async () => {
    setRefreshing(true);
    await m.reload();
    setRefreshing(false);
  };
  const onVote = (optionId) =>
    m
      .vote(optionId)
      .catch((e) =>
        Alert.alert('Vote didn’t go through', e?.response?.data?.message || 'Please try again.')
      );
  const invite = (plan) =>
    sharePlanInvite(plan.id, plan.name).catch(() =>
      Alert.alert('Couldn’t create an invite', 'Check your connection and try again.')
    );
  const create = async (title, idemKey) => {
    const created = await createPlan({ title }, idemKey);
    setSheet(false);
    navigation.push('Plan', { planId: created._id });
  };

  const data = m.data;
  const plans = data?.plans || [];
  const solo = data?.soloPlanId ? plans.find((p) => p.id === data.soloPlanId) : null;
  const typingFor = m.typingFor;

  const top = (
    <View>
      {m.offline ? <OfflinePill /> : null}
      {m.livePoll ? (
        <View style={styles.block}>
          <LiveVoteBanner
            poll={m.livePoll}
            onVote={onVote}
            onOpen={() => openPlan(m.livePoll.planId)}
          />
        </View>
      ) : null}
      {solo ? (
        <View style={styles.block}>
          <CrewNudgeCard planName={solo.name} onInvite={() => invite(solo)} />
        </View>
      ) : null}
      {plans.length ? (
        <Text
          style={[T.tag, styles.label, { color: colors.home.faint }]}
          maxFontSizeMultiplier={MAX_SCALE}
          accessibilityRole="header"
        >
          YOUR CREWS
        </Text>
      ) : null}
    </View>
  );

  let body;
  if (m.error && !data) {
    body = <HubError onRetry={m.reload} topInset={0} />;
  } else if (m.loading) {
    body = (
      <View style={styles.list}>
        <PlanRowSkeletons />
      </View>
    );
  } else {
    body = (
      <Animated.FlatList
        data={plans}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => (
          <PlanRow
            plan={item}
            typing={typingFor(item.conversationId)}
            onPress={() => openPlan(item.id)}
          />
        )}
        ListHeaderComponent={top}
        ListEmptyComponent={<EmptyPlans onStart={() => setSheet(true)} />}
        ListFooterComponent={
          m.loadingMore ? <ActivityIndicator style={styles.more} color={colors.textMuted} /> : null
        }
        onEndReached={m.loadMore}
        onEndReachedThreshold={0.4}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 96 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      />
    );
  }

  return (
    <View
      style={[styles.container, { backgroundColor: colors.background, paddingTop: insets.top }]}
    >
      <View style={styles.header}>
        <PlansHeader onBack={navigation.goBack} unreadTotal={data?.unreadTotal || 0} />
      </View>
      {body}
      {plans.length ? (
        <NewPlanFab hidden={hidden} bottom={insets.bottom + 20} onPress={() => setSheet(true)} />
      ) : null}
      <StartPlanSheet visible={sheet} onClose={() => setSheet(false)} onCreate={create} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: PAD - 4 },
  list: { paddingHorizontal: PAD, paddingTop: GAP },
  block: { marginBottom: GAP + 4 },
  label: { marginTop: 8, marginBottom: 4 },
  more: { marginVertical: 16 },
});
