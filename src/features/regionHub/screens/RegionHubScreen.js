import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, RefreshControl, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { useTheme } from '../../../hooks/useTheme';
import { useTopInset } from '../../../hooks/useTopInset';
import { useRegionHub } from '../hooks/useRegionHub';
import { useHubActions } from '../hooks/useHubActions';
import HubHero from '../components/HubHero';
import HubHeaderBar from '../components/HubHeaderBar';
import HubBody from '../components/HubBody';
import HubSkeleton, { HubError } from '../components/HubSkeleton';
import ItemSheet from '../components/ItemSheet';
import PlanCTA, { PLAN_CTA_SPACE } from '../components/PlanCTA';
import PlannerSheet from '../../planner/components/PlannerSheet';
import { isLiveHub } from '../utils/hubStyle';

/**
 * Region Hub: everything about one region on one page. Hero photo, live
 * news and events, trending spots, tapes, trips with live demand,
 * communities and operators, with a sticky "Plan a trip" button where trips
 * are live. Every Indian state has one.
 *
 * Params: { regionKey, name? } (name paints the header before data lands).
 */
export default function RegionHubScreen({ navigation, route }) {
  const { regionKey, name: initialName, itemSlug } = route.params || {};
  const { colors } = useTheme();
  const topInset = useTopInset();
  const { height: screenH } = useWindowDimensions();
  const heroHeight = Math.round(Math.min(Math.max(screenH * 0.52, 360), 520));

  const { data: hub, loading, error, refreshing, refresh, retry } = useRegionHub(regionKey);
  const actions = useHubActions(navigation, hub?.region || { key: regionKey, name: initialName });
  const [item, setItem] = useState(null);
  // Opened from Home's "Happening now": show that item's sheet once it loads.
  const openedItem = useRef(false);
  useEffect(() => {
    if (!hub || !itemSlug || openedItem.current) return;
    openedItem.current = true;
    const found = [...(hub.happening || []), ...(hub.dontMiss || [])].find(
      (i) => i.slug === itemSlug
    );
    if (found) setItem(found);
  }, [hub, itemSlug]);
  const [planning, setPlanning] = useState(false);

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    scrollY.value = e.contentOffset.y;
  });

  const openSpotFromSheet = useCallback(
    (spotKey) => {
      setItem(null);
      actions.openSpot(spotKey);
    },
    [actions]
  );

  const title = hub?.region.name || initialName || '';

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {error ? (
        <HubError onRetry={retry} topInset={topInset} />
      ) : (
        <Animated.ScrollView
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          // Vertical only: no sideways drift or bounce while the back swipe runs.
          alwaysBounceHorizontal={false}
          directionalLockEnabled
          style={styles.clip}
          contentContainerStyle={{
            paddingBottom: (hub && !isLiveHub(hub) ? 0 : PLAN_CTA_SPACE) + SPACER * 2,
          }}
          refreshControl={
            hub ? (
              <RefreshControl
                refreshing={refreshing}
                onRefresh={refresh}
                tintColor="#FFFFFF"
                progressViewOffset={topInset + 40}
              />
            ) : undefined
          }
        >
          {loading || !hub ? (
            <HubSkeleton heroHeight={heroHeight} />
          ) : (
            <>
              <HubHero hub={hub} scrollY={scrollY} height={heroHeight} />
              <HubBody hub={hub} actions={actions} onOpenItem={setItem} />
            </>
          )}
        </Animated.ScrollView>
      )}

      <HubHeaderBar
        title={title}
        scrollY={scrollY}
        fadeStart={heroHeight - topInset - 48}
        topInset={topInset}
        onBack={navigation.goBack}
      />

      {/* Planning matches trips, so only where trips are live. */}
      {hub && isLiveHub(hub) ? (
        <PlanCTA regionName={hub.region.name} onPress={() => setPlanning(true)} />
      ) : null}

      <ItemSheet
        item={item}
        regionKey={hub?.region?.key || regionKey}
        onClose={() => setItem(null)}
        onOpenSpot={openSpotFromSheet}
      />
      {planning && hub ? (
        <PlannerSheet
          region={hub.region}
          onClose={() => setPlanning(false)}
          onSubmit={({ params, whenLabel }) => {
            setPlanning(false);
            navigation.push('MatchedTrips', { params, whenLabel, regionName: hub.region.name });
          }}
        />
      ) : null}
    </View>
  );
}

const SPACER = 16;

const styles = StyleSheet.create({
  container: { flex: 1, overflow: 'hidden' },
  clip: { overflow: 'hidden' },
});
