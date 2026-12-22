import React, { useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { View, Animated, Text, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import HomeHeader from '../components/HomeHeader';
import HomeCarousel from '../components/HomeCarousel';
import BookTripSection from '../components/sections/BookTripSection';
import HomeActionsSection from '../components/sections/HomeActionsSection';
import HappeningNowSection from '../components/sections/HappeningNowSection';
import TapeOfTheDaySection from '../components/sections/TapeOfTheDaySection';
import PlanWithFriendsCard from '../components/sections/PlanWithFriendsCard';
import ShowcaseVideoCard from '../components/sections/ShowcaseVideoCard';
import HomeSkeleton from '../components/sections/HomeSkeleton';
import AmbientGlow from '../components/sections/AmbientGlow';
import Reveal from '../components/sections/Reveal';
import FactsCarousel from '../components/sections/FactsCarousel';
import QuestionOfDayCard from '../components/sections/QuestionOfDayCard';
import StartPlanSheet from '../components/sheets/StartPlanSheet';
import { PAD, SECTION_GAP, T } from '../components/sections/layout';
import { CAROUSEL_SLIDES } from '../data/carouselSlides';
import { useHome } from '../hooks/useHome';
import { useHomeActions } from '../hooks/useHomeActions';
import { useQuestionOfDay } from '../hooks/useQuestionOfDay';
import { useTodaysFacts } from '../../facts/hooks/useTodaysFacts';

/**
 * Home: header and carousel over a soft glow taken from the current slide,
 * then "Book a trip" (search + place chips: the shortest way to a booking,
 * from the trip catalogue on the phone), then "Did you know?" facts and
 * Question of the day (their own requests, shown even if /home fails),
 * then what the app does: actions + live map, the how-it-works video,
 * Happening now, Tape of the day and planning with friends. One request
 * (useHome); sections ease in once as they scroll into view and hide
 * themselves when empty.
 */
export default function HomeScreen({ navigation }) {
  const { colors } = useTheme();
  const { data, loading, error, refreshing, refresh, retry } = useHome();
  const { go, sheet, closeSheet, createThen } = useHomeActions(navigation, data);
  const qotd = useQuestionOfDay();
  const facts = useTodaysFacts();
  // Back from the discussion: refresh the comment count quietly.
  const refreshQotd = qotd.refresh;
  useFocusEffect(useCallback(() => refreshQotd(), [refreshQotd]));
  const scrollBus = useRef(new Set()).current; // autoplay + reveal listen for scrolling
  const scrollY = useRef(new Animated.Value(0)).current;
  const glow = useRef(null);
  const onSlide = useCallback((i) => glow.current?.set(CAROUSEL_SLIDES[i]?.glow), []);
  const onScroll = useRef(
    Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
      useNativeDriver: true,
      listener: () => scrollBus.forEach((fn) => fn()),
    })
  ).current;
  // The glow scrolls away with the page (it sits behind the fixed header).
  const glowShift = scrollY.interpolate({
    inputRange: [0, 600],
    outputRange: [0, -600],
    extrapolate: 'clamp',
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Animated.View
        style={[StyleSheet.absoluteFill, { transform: [{ translateY: glowShift }] }]}
        pointerEvents="none"
      >
        <AmbientGlow ref={glow} initial={CAROUSEL_SLIDES[0]?.glow} />
      </Animated.View>
      <HomeHeader />
      <Animated.ScrollView
        showsVerticalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        // The tab bar takes its own space below this screen, so only the section gap is needed.
        contentContainerStyle={{ paddingBottom: SECTION_GAP }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={refresh}
            tintColor={colors.textMuted}
          />
        }
      >
        <View style={styles.carouselWrap}>
          <HomeCarousel
            onSlidePress={(slide) => navigation.navigate(slide.target, slide.params)}
            onActiveChange={onSlide}
          />
        </View>

        <View style={styles.book}>
          <BookTripSection onSearch={go.searchTrips} onPickPlace={go.tripsTo} />
        </View>

        <View style={styles.facts}>
          <FactsCarousel
            facts={facts}
            onOpen={(f, index, list) => navigation.navigate('FactDetail', { facts: list, index })}
          />
        </View>
        <View style={styles.sections}>
          <QuestionOfDayCard
            question={qotd.question}
            streak={qotd.streak}
            loading={qotd.loading}
            failed={qotd.failed}
            onVote={qotd.vote}
            onOpenDiscussion={(q) => navigation.navigate('QuestionDiscussion', { question: q })}
          />
          {loading && !data ? (
            <HomeSkeleton />
          ) : error && !data ? (
            <Pressable onPress={retry} style={styles.retry} accessibilityRole="button">
              <Text style={[T.subtitle, { color: colors.textMuted }]}>
                Couldn’t load. Tap to retry
              </Text>
            </Pressable>
          ) : (
            <>
              <HomeActionsSection stats={data?.mapStats} go={go} />
              <Reveal scrollBus={scrollBus}>
                <ShowcaseVideoCard scrollBus={scrollBus} />
              </Reveal>
              <Reveal scrollBus={scrollBus}>
                <HappeningNowSection
                  items={data?.happening}
                  onOpen={go.happening}
                  onSeeAll={go.happeningAll}
                />
              </Reveal>
              <Reveal scrollBus={scrollBus}>
                <TapeOfTheDaySection
                  tape={data?.tapeOfDay}
                  scrollBus={scrollBus}
                  onOpen={() => go.openTape(data.tapeOfDay)}
                  onBook={() => go.bookTape(data.tapeOfDay)}
                  onMore={go.tapes}
                />
              </Reveal>
              <Reveal scrollBus={scrollBus}>
                <PlanWithFriendsCard
                  plan={data?.activePlan}
                  onStart={go.startPlan}
                  onInvite={go.invitePlan}
                  onOpenPlan={go.openPlan}
                />
              </Reveal>
            </>
          )}
        </View>
      </Animated.ScrollView>
      <StartPlanSheet visible={Boolean(sheet)} onClose={closeSheet} onCreate={createThen} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  carouselWrap: { paddingTop: 16 },
  // Tighter under the carousel so "Book a trip" shows on the first screen.
  book: { marginTop: 24 }, // + the carousel dots' 8 = 32
  facts: { marginTop: SECTION_GAP },
  sections: { marginTop: 44, gap: SECTION_GAP },
  retry: { paddingHorizontal: PAD, paddingVertical: 14, minHeight: 44 },
});
