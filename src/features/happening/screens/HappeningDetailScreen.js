import React, { useMemo } from 'react';
import { View, Text, ScrollView, Share, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../../components/Button';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { appLink } from '../../../config';
import { FONTS } from '../../../theme';
import { PAD, T } from '../../home/components/sections/layout';
import { itemImageFor } from '../../regionHub/utils/hubImages';
import { useTripCatalog } from '../../tripSearch/hooks/useTripCatalog';
import { countTrips } from '../../tripSearch/utils/tripSearch';
import HappeningHero from '../components/HappeningHero';
import HappeningAbout from '../components/HappeningAbout';
import BookTripBar, { BOOK_BAR_HEIGHT } from '../components/BookTripBar';
import { useHappeningItem } from '../hooks/useHappeningItem';
import { cardTag, isLiveTag } from '../utils/openHappening';

/**
 * One "Happening now" (or "Don't miss") item, e.g. Shimla Winter Carnival.
 * Only about that item:
 *
 *   photo, kind and when, title, place
 *   When / Where / Type, the summary and description, how sure the dates are
 *   "Book a trip to Shimla" pinned at the bottom -> every trip to Shimla
 *
 * The button counts trips the same way the trip search lists them (by trip
 * name, places and state), so it never leads to an empty list. Items with
 * no place book trips to their state.
 *
 * Params: { slug, preview? }. `preview` (from the card that was tapped, see
 * openHappening) paints the top at once; a shared link has only the slug.
 */
export default function HappeningDetailScreen({ navigation, route }) {
  const { slug, preview = {} } = route.params || {};
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { data, failed, missing, retry } = useHappeningItem(slug);
  const catalog = useTripCatalog();

  const item = data?.item;
  const region = data?.region;
  const place = data?.place;
  const regionKey = region?.key || preview.regionKey;
  const placeKey = data ? place?.key : preview.placeKey;
  const photo = itemImageFor(
    { imageUrl: item?.coverUrl || preview.coverUrl, place: placeKey },
    regionKey
  );
  const placeName = place?.name || preview.placeName || '';
  const stateName = region?.name || preview.state || '';
  const where = [placeName, stateName].filter(Boolean).join(', ');
  const top = item || preview; // title and tag: loaded, else from the card

  // Where trips are booked to: the item's place, else its state.
  const bookTo = data ? place?.name || region.name : '';
  const tripCount = useMemo(() => {
    if (!bookTo || catalog.loading) return null; // not known yet: no bar
    return countTrips(catalog.trips, bookTo);
  }, [bookTo, catalog.loading, catalog.trips]);

  const back = () =>
    navigation.canGoBack() ? navigation.goBack() : navigation.navigate('MainTabs');

  const share = () => {
    const lines = [`${top.title}${where ? ` · ${where}` : ''}`];
    if (item?.meta) lines.push(item.meta);
    lines.push(appLink(`happening/${slug}`));
    Share.share({ message: lines.join('\n') }).catch(() => {});
  };

  const bookTrip = () => navigation.push('TripSearch', { query: bookTo });

  let body;
  if (missing) {
    body = (
      <View style={styles.state}>
        <Text style={[T.subtitle, styles.stateText, { color: colors.textMuted }]}>
          This isn’t available anymore.
        </Text>
        <Button title="Go back" variant="outline" onPress={back} style={styles.stateButton} />
      </View>
    );
  } else if (!data && failed) {
    body = (
      <View style={styles.state}>
        <Text style={[T.subtitle, styles.stateText, { color: colors.textMuted }]}>
          Couldn’t load this. Check your connection.
        </Text>
        <Button title="Try again" variant="outline" onPress={retry} style={styles.stateButton} />
      </View>
    );
  } else if (!data) {
    body = (
      <View style={styles.content}>
        <Skeleton width="100%" height={64} radius={16} />
        <Skeleton width="80%" height={20} style={styles.skeletonGap} />
        <Skeleton width="100%" height={60} style={styles.skeletonGap} />
      </View>
    );
  } else {
    body = (
      <View style={styles.content}>
        <HappeningAbout item={item} where={place?.name || region.name} />
        {item.imageCredit ? (
          <Text style={[styles.credit, { color: colors.textMuted }]}>
            {`Photo: ${item.imageCredit}`}
          </Text>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        // Room for the pinned "Book a trip" bar.
        contentContainerStyle={{ paddingBottom: BOOK_BAR_HEIGHT + insets.bottom + 24 }}
      >
        <HappeningHero
          photo={photo}
          tag={cardTag(top)}
          live={isLiveTag(top)}
          title={top.title || ''}
          where={where}
          onBack={back}
          onShare={top.title ? share : undefined}
        />
        {body}
      </ScrollView>
      <BookTripBar place={bookTo} tripCount={tripCount} onPress={bookTrip} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: PAD, paddingTop: 20 },
  skeletonGap: { marginTop: 14 },
  state: { alignItems: 'center', paddingHorizontal: PAD, paddingTop: 40 },
  stateText: { textAlign: 'center' },
  stateButton: { marginTop: 16, minWidth: 160 },
  credit: { ...FONTS.body, fontSize: 11.5, marginTop: 16 },
});
