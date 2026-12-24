import React, { useEffect, useRef } from 'react';
import { View, Text, FlatList, RefreshControl, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RotateCw } from 'lucide-react-native';
import RateTripSheet from '../../ratings/components/RateTripSheet';
import { useMyTrips } from '../hooks/useMyTrips';
import { useDemoComplete } from '../hooks/useDemoComplete';
import { useTicketActions } from '../hooks/useTicketActions';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, LAYOUT } from '../../../theme';
import MyTripsTopBar from './MyTripsTopBar';
import GroupSheet from './GroupSheet';
import TripTicket from './ticket/TripTicket';
import TicketSkeleton from './ticket/TicketSkeleton';
import EmptyTicket from './ticket/EmptyTicket';
import { TITLE_SCALE } from './ticket/styles';

const GAP = SPACING.md + 2;

/** My Trips: every booking (and pass shared with you) as a boarding pass. */
export default function MyTripsView({ navigation }) {
  const insets = useSafeAreaInsets();
  const { colors, typography } = useTheme();
  const trips = useMyTrips();
  const demoComplete = useDemoComplete();
  // Back from an invoice or a join (maybe after a change): quietly reload.
  const reload = useRef(trips.retry);
  reload.current = trips.retry;
  const act = useTicketActions(navigation, { onChanged: () => reload.current() });
  const seen = useRef(false);
  useEffect(
    () =>
      navigation.addListener('focus', () => {
        if (seen.current) reload.current();
        seen.current = true;
      }),
    [navigation]
  );

  const n = trips.tickets.length;
  const header = (
    <View style={styles.head}>
      <Text style={typography.h1} maxFontSizeMultiplier={TITLE_SCALE} accessibilityRole="header">
        My Trips
      </Text>
      <Text style={[typography.body, { color: colors.textMuted }]}>
        Your passes. Tap one for the invoice.
      </Text>
    </View>
  );

  let body = null;
  if (trips.loading) body = [0, 1, 2].map((i) => <TicketSkeleton key={i} />);
  else if (trips.error)
    body = (
      <Pressable
        onPress={trips.retry}
        style={styles.error}
        accessibilityRole="button"
        accessibilityLabel="Couldn't load your trips. Tap to retry"
      >
        <RotateCw size={20} color={colors.textMuted} />
        <Text style={[typography.body, { color: colors.textMuted }]}>
          Couldn&apos;t load your trips. Tap to retry
        </Text>
      </Pressable>
    );
  else if (!n)
    body = (
      <EmptyTicket onExplore={() => navigation.navigate('MainTabs', { screen: 'ExploreTab' })} />
    );

  return (
    <View style={[styles.flex, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <MyTripsTopBar
        count={n}
        more={trips.hasMore}
        onBack={() => navigation.goBack()}
        onJoin={() => navigation.navigate('PassJoin')}
      />
      <FlatList
        data={body ? [] : trips.tickets}
        keyExtractor={(t) => t.key}
        renderItem={({ item }) => (
          <TripTicket
            ticket={item}
            onOpen={act.open}
            onRate={act.rate}
            onPay={act.pay}
            onPostTape={act.postTape}
            onGroup={act.group}
            onLongPress={demoComplete || undefined}
          />
        )}
        ListHeaderComponent={
          <>
            {header}
            {body ? <View style={styles.gap}>{body}</View> : null}
          </>
        }
        ItemSeparatorComponent={Separator}
        contentContainerStyle={[styles.content, { paddingBottom: SPACING.xl + insets.bottom }]}
        refreshControl={
          <RefreshControl
            refreshing={trips.refreshing}
            onRefresh={trips.refresh}
            tintColor={colors.textMuted}
          />
        }
        onEndReached={trips.loadMore}
        onEndReachedThreshold={0.5}
        initialNumToRender={6}
        windowSize={7}
        removeClippedSubviews={false}
      />
      <RateTripSheet target={act.rating} onClose={act.closeRating} onSaved={trips.rememberRating} />
      <GroupSheet ticket={act.groupTicket} onClose={act.closeGroup} onChanged={trips.retry} />
    </View>
  );
}

const Separator = () => <View style={{ height: GAP }} />;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { gap: SPACING.xs, marginBottom: SPACING.lg },
  content: {
    paddingHorizontal: SPACING.md,
    width: '100%',
    maxWidth: LAYOUT.contentMaxWidth,
    alignSelf: 'center',
  },
  gap: { gap: GAP },
  error: { alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.xl },
});
