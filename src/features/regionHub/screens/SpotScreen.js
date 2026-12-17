import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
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
import ItemSheet from '../components/ItemSheet';
import EmptyNote from '../components/EmptyNote';
import { HubError } from '../components/HubSkeleton';
import { spotTint } from '../utils/hubStyle';
import { spotImageFor } from '../utils/hubImages';
import { LIVE_REGION_KEYS } from '../../../data/indiaStates';

/** One spot inside a region (e.g. Spiti Valley). Params: { regionKey, spotKey }. */
export default function SpotScreen({ navigation, route }) {
  const { regionKey, spotKey } = route.params || {};
  const { colors } = useTheme();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [item, setItem] = useState(null);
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
  const empty =
    data && !highlights.length && !items.length && !data.tapes.length && !packages.length;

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
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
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
          {highlights.length ? (
            <HubSection title="Top things to do">
              <SpotHighlights items={highlights} />
            </HubSection>
          ) : null}
          {items.length ? (
            <HubSection title="Good to know">
              <HappeningList items={items} onOpen={setItem} regionKey={regionKey} />
            </HubSection>
          ) : null}
          {data.tapes.length ? (
            <HubSection title="Tapes from here" bleed>
              <TapesRail tapes={data.tapes} onOpen={(i) => actions.openTapes(data.tapes, i)} />
            </HubSection>
          ) : null}
          {packages.length ? (
            <HubSection title="Trips that go here">
              {packages.map((t) => (
                <PackageRow key={t._id} trip={t} onPress={actions.openTrip} />
              ))}
            </HubSection>
          ) : null}
          {empty ? (
            <EmptyNote text="No tapes or trips here yet. Be the first to post one." />
          ) : null}
        </ScrollView>
      )}
      <ItemSheet item={item} regionKey={regionKey} onClose={() => setItem(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { padding: SPACING.md },
  scroll: { paddingBottom: SPACING.xxl },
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
