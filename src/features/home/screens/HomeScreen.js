import React, { useCallback, useRef } from 'react';
import { View, ScrollView, Text, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { prefetchReel } from '../../reels/pinnedReelCache';
import { useTheme } from '../../../hooks/useTheme';
import HomeHeader from '../components/HomeHeader';
import BookSection from '../components/sections/BookSection';
import PopularPlacesSection from '../components/sections/PopularPlacesSection';
import TripsThisWeekSection from '../components/sections/TripsThisWeekSection';
import HomeActionsSection from '../components/sections/HomeActionsSection';
import HomeMapCard from '../components/sections/HomeMapCard';
import HappeningNowSection from '../components/sections/HappeningNowSection';
import TapeOfTheDaySection from '../components/sections/TapeOfTheDaySection';
import PlanWithFriendsCard from '../components/sections/PlanWithFriendsCard';
import ShowcaseVideoCard from '../components/sections/ShowcaseVideoCard';
import HomeSkeleton from '../components/sections/HomeSkeleton';
import Reveal from '../components/sections/Reveal';
import StartPlanSheet from '../components/sheets/StartPlanSheet';
import { PAD, SECTION_GAP, T } from '../components/sections/layout';
import { useHome } from '../hooks/useHome';
import { useHomeActions } from '../hooks/useHomeActions';

/**
 * Home, top to bottom: header; Trips | Hostels & stays switch + search;
 * Popular places (city circles); Trips this week; the four feature tiles;
 * Tape of the day; the live map card; the
 * how-it-works video; Happening now; planning with friends.
 *
 * Search, places, trips, tiles, map and video never wait for /home
 * (useHome): they use bundled data, the trip catalogue on the phone, or
 * their own requests. Tape of the day, Happening now and the plan card come
 * from /home; while it loads the tape's spot shows a skeleton, and if it
 * fails a "Tap to retry" row. Sections ease in as they scroll into view and
 * hide themselves when empty.
 */
export default function HomeScreen({ navigation }) {
  const { colors } = useTheme();
  const { data, loading, error, refreshing, refresh, retry } = useHome();
  const { go, sheet, closeSheet, createThen } = useHomeActions(navigation, data);
  // Fetch Tape of the day's full tape in the background (and again whenever
  // Home is back in focus, as the cache is short-lived), so tapping it opens
  // the Tapes tab straight on it: no loading step, no flicker.
  const tapeId = data?.tapeOfDay?.id;
  useFocusEffect(
    useCallback(() => {
      if (tapeId) prefetchReel(tapeId);
    }, [tapeId])
  );
  const scrollBus = useRef(new Set()).current; // autoplay + reveal listen for scrolling
  const onScroll = useCallback(() => scrollBus.forEach((fn) => fn()), [scrollBus]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <HomeHeader />
      <ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        // The tab bar takes its own space below this screen, so only the section gap is needed.
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.textMuted}
          />
        }
      >
        <BookSection go={go} />
        <PopularPlacesSection onOpen={go.spot} />
        <TripsThisWeekSection onOpen={go.trip} />
        <HomeActionsSection go={go} />

        {loading && !data ? (
          <HomeSkeleton />
        ) : error && !data ? (
          <Pressable onPress={retry} style={styles.retry} accessibilityRole="button">
            <Text style={[T.subtitle, { color: colors.textMuted }]}>
              Couldn’t load. Tap to retry
            </Text>
          </Pressable>
        ) : data?.tapeOfDay ? (
          <Reveal scrollBus={scrollBus}>
            <TapeOfTheDaySection
              tape={data.tapeOfDay}
              scrollBus={scrollBus}
              onOpen={() => go.openTape(data.tapeOfDay)}
            />
          </Reveal>
        ) : null}

        <HomeMapCard stats={data?.mapStats} onPress={go.map} />
        <Reveal scrollBus={scrollBus}>
          <ShowcaseVideoCard scrollBus={scrollBus} />
        </Reveal>
        {data ? (
          <>
            {data.happening?.length ? (
              <Reveal scrollBus={scrollBus}>
                <HappeningNowSection
                  items={data.happening}
                  onOpen={go.happening}
                  onSeeAll={go.happeningAll}
                />
              </Reveal>
            ) : null}
            <Reveal scrollBus={scrollBus}>
              <PlanWithFriendsCard
                plan={data.activePlan}
                onStart={go.startPlan}
                onInvite={go.invitePlan}
                onOpenPlan={go.openPlan}
              />
            </Reveal>
          </>
        ) : null}
      </ScrollView>
      <StartPlanSheet visible={Boolean(sheet)} onClose={closeSheet} onCreate={createThen} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  // Every section is a direct child, so one gap spaces them all; an empty
  // (hidden) section takes no gap.
  content: { paddingTop: 12, paddingBottom: SECTION_GAP, gap: SECTION_GAP },
  retry: { paddingHorizontal: PAD, paddingVertical: 14, minHeight: 44 },
});
