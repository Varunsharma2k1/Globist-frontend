import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, FlatList, Keyboard, StyleSheet } from 'react-native';
import { ArrowLeft, Search, X } from 'lucide-react-native';
import Input from '../../../components/Input';
import Button from '../../../components/Button';
import Skeleton from '../../../components/Skeleton';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { useTopInset } from '../../../hooks/useTopInset';
import { useFocusAfterTransition } from '../../../hooks/useFocusAfterTransition';
import { FONTS, SPACING, LAYOUT } from '../../../theme';
import PackageRow from '../../regionHub/components/PackageRow';
import EmptyNote from '../../regionHub/components/EmptyNote';
import SoonCard from '../../regionHub/components/SoonCard';
import { Rocket } from 'lucide-react-native';
import DestinationChips from '../components/DestinationChips';
import { useTripCatalog } from '../hooks/useTripCatalog';
import { popularDestinations, searchTrips } from '../utils/tripSearch';

/**
 * "Book a trip": find a trip by place and get to its booking in a few taps.
 *
 *   Home "Manali" chip -> this screen (Manali's trips) -> trip page -> Book now
 *
 * Type a place (or tap a chip) and the trips that go there appear as you
 * type, soonest departure first. Searching runs on the phone over the trip
 * catalogue (see useTripCatalog), so it's instant and works offline.
 *
 * Params: { query? } - a place to search straight away (from a Home chip).
 * Without it the keyboard comes up once the screen has slid in.
 */
export default function TripSearchScreen({ navigation, route }) {
  const initialQuery = route.params?.query || '';
  const { colors } = useTheme();
  const topInset = useTopInset();
  const [query, setQuery] = useState(initialQuery);
  const { trips, loading, failed, retry } = useTripCatalog();

  const results = useMemo(() => searchTrips(trips, query), [trips, query]);
  const destinations = useMemo(() => popularDestinations(trips), [trips]);
  const typed = query.trim();

  // Keyboard up once the screen has slid in (not mid-slide: glitchy on Android).
  const inputRef = useFocusAfterTransition(navigation, !initialQuery);

  const openTrip = useCallback(
    (trip) => navigation.push('TripDetail', { tripId: trip._id, title: trip.title }),
    [navigation]
  );

  const pickPlace = useCallback((name) => {
    setQuery(name);
    Keyboard.dismiss();
  }, []);

  const label = (text) => (
    <Text style={[styles.label, { color: colors.textMuted }]} accessibilityRole="header">
      {text}
    </Text>
  );

  // Above the list: popular places while nothing is typed, else the count.
  let header = null;
  if (!typed && trips.length) {
    header = (
      <View>
        {label('POPULAR PLACES')}
        <DestinationChips destinations={destinations} onPick={pickPlace} />
        {label('DEPARTING SOON')}
      </View>
    );
  } else if (typed && results.length) {
    const noun = results.length === 1 ? 'TRIP' : 'TRIPS';
    header = label(`${results.length} ${noun} FOR “${typed.toUpperCase()}”`);
  }

  // What the list shows when it has no rows.
  let empty = null;
  if (loading) {
    empty = (
      <View>
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} width="100%" height={104} style={styles.skeleton} />
        ))}
      </View>
    );
  } else if (failed && !trips.length) {
    empty = (
      <EmptyNote text="Couldn’t load trips. Check your connection.">
        <Button title="Try again" variant="outline" onPress={retry} style={styles.retry} />
      </EmptyNote>
    );
  } else if (typed) {
    empty = (
      <View>
        <SoonCard
          icon={Rocket}
          text={`Trips to “${typed}” will be live here soon. Try one of these meanwhile.`}
        />
        {destinations.length ? (
          <>
            {label('TRY ONE OF THESE')}
            <DestinationChips destinations={destinations} onPick={pickPlace} />
          </>
        ) : null}
      </View>
    );
  } else {
    empty = <SoonCard icon={Rocket} text="New trips will be live here soon." />;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.top,
          { paddingTop: topInset + SPACING.sm, borderBottomColor: colors.divider },
        ]}
      >
        <PressableScale
          onPress={navigation.goBack}
          style={styles.back}
          scaleTo={0.9}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ArrowLeft size={22} color={colors.ink} />
        </PressableScale>
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder="Where do you want to go?"
          leftIcon={<Search size={17} color={colors.textMuted} />}
          rightIcon={query ? <X size={16} color={colors.textMuted} /> : null}
          onRightIconPress={query ? () => setQuery('') : undefined}
          returnKeyType="search"
          autoCorrect={false}
          inputRef={inputRef}
          style={styles.input}
        />
      </View>

      <FlatList
        // Render ~3 screens of rows, not the default 21: less work per

        // scroll frame, which is what keeps Android smooth.

        initialNumToRender={6}

        windowSize={7}
        data={loading ? [] : results}
        keyExtractor={(trip) => String(trip._id)}
        renderItem={({ item }) => <PackageRow trip={item} onPress={openTrip} />}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    paddingLeft: SPACING.sm,
    paddingRight: SPACING.lg,
    paddingBottom: SPACING.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  back: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, marginBottom: 0 },
  list: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xxl,
    width: '100%',
    maxWidth: LAYOUT.contentMaxWidth,
    alignSelf: 'center',
  },
  label: {
    ...FONTS.display,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1.4,
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm + 2,
  },
  skeleton: { marginTop: SPACING.md },
  retry: { marginTop: SPACING.md },
});
