import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import Skeleton from '../../../components/Skeleton';
import Button from '../../../components/Button';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from '../../../components/Header';
import { useTheme } from '../../../hooks/useTheme';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { SPACING, LAYOUT, FONTS } from '../../../theme';
import { OCCUPANCY_LABELS, defaultOccupancy, priceForOccupancy } from '../../../data/occupancy';
import { useTripDetail } from '../hooks/useTripDetail';
import { useSavedTrip } from '../hooks/useSavedTrip';
import TripDetailHero from '../components/TripDetailHero';
import TripOverview from '../components/TripOverview';
import TripOccupancyPicker from '../components/TripOccupancyPicker';
import TripItinerary from '../components/TripItinerary';
import TripInclusionsList from '../components/TripInclusionsList';
import TripBottomBar from '../components/TripBottomBar';
import TripDepartures from '../components/TripDepartures';
import TripPolicies from '../components/TripPolicies';
import TripRail from '../../../components/TripRail';
import { useListingShare } from '../../../hooks/useListingShare';
import ReelShareSheet from '../../reels/components/ReelShareSheet';
import ShareToast from '../../reels/components/ShareToast';
import * as catalog from '../../../cache/catalog';

/** Trips to suggest at the end: the server's related trips, else same region / landscape. */
function moreLike(item) {
  if (item.relatedTrips?.length) return item.relatedTrips.slice(0, 8);
  const all = (catalog.peek('trips') || []).filter((t) => t._id !== item._id);
  const sameRegion = all.filter((t) => t.region?.name && t.region?.name === item.region?.name);
  const sameType = all.filter((t) => t.imageType === item.imageType && !sameRegion.includes(t));
  return [...sameRegion, ...sameType].slice(0, 8);
}

/**
 * TripDetailScreen Component
 *
 * Cover photo, overview (agency with verified tick + rating), room-sharing
 * picker, day-wise itinerary, inclusions/exclusions, and a booking bar
 * priced for the selected room sharing. Data fetching lives in
 * useTripDetail; each visual section is its own component (see
 * ../components) — this file is just the layout.
 */
export default function TripDetailScreen({ route, navigation }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  // `referral` is only present when the user arrived from a reel's Book
  // button; it's passed through untouched so Booking can attribute it.
  // `date`: from a community "Join my trip" post: that departure is picked in
  // advance when they tap Book (they can still choose another).
  const { tripId, referral, date: joinDate } = route.params || {};
  const { trip: item, loading, error, retry } = useTripDetail(tripId);
  const [pickedOccupancy, setPickedOccupancy] = useState(null);
  const { requireAuth } = useRequireAuth(navigation);
  const { saved, canSave, toggle: toggleSave } = useSavedTrip(tripId);
  const share = useListingShare('trip', item);

  if (loading) {
    return (
      <View style={styles.container}>
        <Header title="Trip Itinerary" onBack={() => navigation.goBack()} />
        <View style={styles.skeleton}>
          <Skeleton width="100%" height={260} radius={0} />
          <View style={styles.skeletonBody}>
            <Skeleton width="70%" height={24} />
            <Skeleton width="45%" height={16} />
            <Skeleton width="100%" height={96} style={{ marginTop: SPACING.md }} />
            <Skeleton width="100%" height={96} />
          </View>
        </View>
      </View>
    );
  }

  if (!item) {
    return (
      <View style={styles.container}>
        <Header title="Trip" onBack={() => navigation.goBack()} />
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error || 'This trip is no longer available.'}</Text>
          <Button
            title="Try again"
            variant="outline"
            onPress={retry}
            style={{ marginTop: SPACING.md }}
          />
        </View>
      </View>
    );
  }

  const occupancy = pickedOccupancy || defaultOccupancy(item);

  // Booking needs an account: guests sign in first, then land on Booking.
  // `date`: a batch tapped on this page, pre-picked in booking.
  const handleBook = (date) => {
    if (item.bookingsOpen === false) return; // agency can't take bookings yet
    const params = {
      trip: item,
      referral,
      occupancy,
      date: typeof date === 'string' ? date : joinDate || null,
    };
    if (requireAuth({ name: 'Booking', params })) navigation.navigate('Booking', params);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <TripDetailHero
          trip={item}
          onBack={() => navigation.goBack()}
          saved={saved}
          onShare={item?._id && !['draft', 'paused'].includes(item.status) ? share.open : undefined}
          onToggleSave={
            canSave
              ? () => requireAuth({ name: 'TripDetail', params: route.params }) && toggleSave()
              : undefined
          }
        />
        <View style={styles.content}>
          <TripOverview
            trip={item}
            onAgencyPress={(agency) => navigation.navigate('AgencyProfile', { agency })}
          />
          <TripOccupancyPicker
            options={item.occupancyPricing}
            value={occupancy}
            onChange={setPickedOccupancy}
          />
          <TripDepartures departures={item.departures} onPick={handleBook} />
          <TripInclusionsList description={item.description} highlights={item.highlights} />
          <TripItinerary itinerary={item.itinerary} />
          <TripInclusionsList
            inclusions={item.inclusions}
            exclusions={item.exclusions}
            packingList={item.packingList}
          />
          <TripPolicies notes={item.notes} cancellationPolicy={item.cancellationPolicy} />
          {/* Never a dead end: the page always leads to another trip. */}
          <TripRail
            title="You might also like"
            trips={moreLike(item)}
            onOpen={(t) => navigation.push('TripDetail', { tripId: t._id, title: t.title })}
          />
        </View>
      </ScrollView>

      <TripBottomBar
        price={priceForOccupancy(item, occupancy)}
        originalPrice={item.originalPrice}
        gstPercent={item.gstPercent}
        priceNote={occupancy ? OCCUPANCY_LABELS[occupancy] : null}
        onBookPress={handleBook}
        whatsapp={item.bookingMode === 'whatsapp'}
        bookingsOpen={item.bookingsOpen !== false}
        agencyName={item.agency?.name}
      />

      {/* "Send to": chats, group plan chats, people you follow, plus apps. */}
      <ReelShareSheet
        visible={share.visible}
        send={share.send}
        onClose={share.close}
        onSent={share.onSent}
        onApp={share.openApp}
      />
      <ShareToast toast={share.toast} />
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    skeleton: { flex: 1 },
    skeletonBody: { padding: SPACING.lg, gap: SPACING.sm },
    errorBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xl },
    errorText: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
      textAlign: 'center',
    },
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: SPACING.lg,
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
  });
}
