import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { TYPE } from '../../../theme/typography';
import { getRegionSpot } from '../../../api/regionHub';
import { useHubActions } from '../hooks/useHubActions';
import HubSection from '../components/HubSection';
import HappeningList from '../components/HappeningList';
import SpotHighlights from '../components/SpotHighlights';
import TapesRail from '../components/TapesRail';
import PackageRow from '../components/PackageRow';
import SoonCard from '../components/SoonCard';
import { Sparkles, Newspaper, Clapperboard, Rocket } from 'lucide-react-native';
import { HubError } from '../components/HubSkeleton';
import { spotTint } from '../utils/hubStyle';
import { spotImageFor } from '../utils/hubImages';
import { LIVE_REGION_KEYS } from '../../../data/indiaStates';
import { useTripCatalog } from '../../tripSearch/hooks/useTripCatalog';
import { bestPlaceSearch } from '../../tripSearch/utils/tripSearch';
import BookTripBar, { BOOK_BAR_HEIGHT } from '../../happening/components/BookTripBar';

/**
 * One spot inside a region (e.g. Spiti Valley). Params: { regionKey, spotKey }.
 * "Book a trip to <spot>" is pinned at the bottom (as on an item's page): it
 * opens the trip search for that spot, or says "No trips to <spot> yet".
 */
export default function SpotScreen({ navigation, route }) {
  const { regionKey, spotKey } = route.params || {};
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const catalog = useTripCatalog();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const actions = useHubActions(navigation, data?.region || { key: regionKey });

  useEffect(() => {
    let on = true;
    setError(null);
    getRegionSpot(regionKey, spotKey)
      .then((d) => on && setData(d))
      .catch((e) => on && setError(e));
    return () => {
      on = false;
    };
  }, [regionKey, spotKey, attempt]);

  const tint = spotTint(0, colors.mode);
  const photo = data ? spotImageFor({ key: data.spot.key, imageUrl: data.spot.imageUrl }) : null;
  const fg = photo ? '#FFFFFF' : tint.fg;
  const items = data ? [...data.happening, ...data.dontMiss] : [];
  // Packages only where trips are live (older servers may still send them).
  const packages = data && LIVE_REGION_KEYS.includes(regionKey) ? data.packages : [];
  const highlights = data?.spot.highlights || [];

  // Trips to this spot, searched the way the trip search lists them. A spot
  // has other names ("Bir Billing": bir, billing), so try each of them.
  const spotName = data?.spot.name || '';
  const booking = useMemo(() => {
    if (!data || catalog.loading) return null; // not known yet: no bar
    // Other names are stored lowercase ("pangong"): capitalise them for the search box.
    const otherNames = (data.spot.places || []).map((n) =>
      n.replace(/\b\w/g, (c) => c.toUpperCase())
    );
    const names = [data.spot.name, ...otherNames];
    return bestPlaceSearch(catalog.trips, names);
  }, [data, catalog.loading, catalog.trips]);
  const bookTrip = () => navigation.push('TripSearch', { query: booking.query });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title={data?.spot.name || ''} onBack={navigation.goBack} />
      {error && !data ? (
        <HubError onRetry={() => setAttempt((n) => n + 1)} topInset={0} />
      ) : !data ? (
        <View style={styles.pad}>
          <Skeleton width="100%" height={120} />
          <Skeleton width="100%" height={220} style={{ marginTop: SPACING.lg }} />
        </View>
      ) : (
        <ScrollView
          // Room for the pinned "Book a trip" bar.
          contentContainerStyle={{ paddingBottom: BOOK_BAR_HEIGHT + insets.bottom + SPACING.lg }}
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.intro, { backgroundColor: tint.bg }]}>
            {photo ? (
              <>
                <Image
                  source={photo}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
                <View style={styles.scrim} />
              </>
            ) : null}
            <Text style={[TYPE.hero, { color: fg }]}>{data.spot.name}</Text>
            {data.spot.blurb ? (
              <Text style={[styles.blurb, { color: fg }]}>{data.spot.blurb}</Text>
            ) : null}
            <Text style={[styles.region, { color: fg }]}>{data.region.name}</Text>
          </View>
          {/* Every spot shows every section; empty ones say "coming soon". */}
          <HubSection title="Top things to do">
            {highlights.length ? (
              <SpotHighlights items={highlights} />
            ) : (
              <SoonCard
                icon={Sparkles}
                text={`The best things to do in ${spotName} will be live here soon.`}
              />
            )}
          </HubSection>
          <HubSection title="Good to know">
            {items.length ? (
              <HappeningList items={items} onOpen={actions.openItem} regionKey={regionKey} />
            ) : (
              <SoonCard
                icon={Newspaper}
                text={`Weather, roads, events and tips for ${spotName} will be live here soon.`}
              />
            )}
          </HubSection>
          <HubSection title="Tapes from here" bleed>
            {data.tapes.length ? (
              <TapesRail tapes={data.tapes} onOpen={(i) => actions.openTapes(data.tapes, i)} />
            ) : (
              <SoonCard
                inset
                icon={Clapperboard}
                text={`Travellers' tapes from ${spotName} will show here soon. Been there? Post the first one.`}
                cta="Share a tape"
                onPress={actions.postTape}
              />
            )}
          </HubSection>
          <HubSection title="Trips that go here">
            {packages.length ? (
              packages.map((t) => <PackageRow key={t._id} trip={t} onPress={actions.openTrip} />)
            ) : (
              <SoonCard
                icon={Rocket}
                text={`Trip packages to ${spotName} will be live here soon.`}
              />
            )}
          </HubSection>
        </ScrollView>
      )}
      {data ? (
        <BookTripBar
          place={spotName}
          tripCount={booking ? booking.count : null}
          onPress={bookTrip}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { padding: SPACING.md },
  intro: {
    marginHorizontal: SPACING.md + 4,
    marginTop: SPACING.md,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    paddingTop: 120,
    overflow: 'hidden',
  },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(12,8,20,0.5)' },
  blurb: { ...FONTS.body, fontSize: 15, lineHeight: 21, marginTop: SPACING.sm },
  region: { ...FONTS.semibold, fontSize: 12, marginTop: SPACING.md, opacity: 0.7 },
});
