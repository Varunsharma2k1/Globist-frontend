import React, { useState } from 'react';
import { View, Text, ActivityIndicator, Alert, Pressable, StyleSheet } from 'react-native';
import { useTripLedger } from '../../../hooks/useTripLedger';
import { demoCompleteBooking } from '../../../api/trips';
import { CONFIG } from '../../../config';
import { Briefcase, Heart } from 'lucide-react-native';
import ExploreTripCard from '../../explore/components/ExploreTripCard';
import BookedTripCard from './BookedTripCard';
import TripRewardActions from './TripRewardActions';
import RateTripRow from '../../ratings/components/RateTripRow';
import RateTripSheet from '../../ratings/components/RateTripSheet';
import { useMyRatings } from '../../ratings/hooks/useMyRatings';
import { useCancelBooking } from '../hooks/useCancelBooking';
import Button from '../../../components/Button';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS, RADIUS } from '../../../theme';

const EMPTY = {
  booked: {
    Icon: Briefcase,
    title: 'No trips yet',
    sub: 'Book a trip from any tape or Explore. It shows up here with its invoice.',
    cta: 'Explore trips',
  },
  saved: {
    Icon: Heart,
    title: 'Nothing saved yet',
    sub: 'Tap ♡ on any trip to keep it here for later.',
    cta: 'Find trips',
  },
};

/**
 * Booked trips (with invoice + "post a tape" actions) or saved trips, used
 * by the profile's tabs and the full My Trips / Saved Trips screens.
 */
export default function ProfileTripsList({ kind, trips, loading, navigation }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { markTripCompleted } = useTripLedger();
  const { ratings, remember } = useMyRatings();
  const [rating, setRating] = useState(null); // trip open in the rate sheet
  const cancelling = useCancelBooking();
  // Demo shortcut for showcasing; hidden in production builds (and the server refuses it there).
  const demoTools = CONFIG.APP_ENV !== 'production';

  const demoComplete = (booking) =>
    Alert.alert(
      'Mark trip as completed?',
      'Demo only: real trips complete by themselves the day after they end. This lets you post a tape for this trip now.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark completed',
          onPress: async () => {
            try {
              if (booking.backendId) await demoCompleteBooking(booking.backendId);
              markTripCompleted(booking._id);
            } catch (e) {
              Alert.alert(
                'Could not complete',
                e.response?.data?.message || 'Check your connection.'
              );
            }
          },
        },
      ]
    );

  if (loading)
    return (
      <View style={styles.loader}>
        <Skeleton width="100%" height={112} radius={RADIUS.lg} />
        <Skeleton width="100%" height={112} radius={RADIUS.lg} />
      </View>
    );

  if (!trips.length) {
    const e = EMPTY[kind];
    return (
      <View style={styles.empty}>
        <e.Icon size={32} color={colors.textMuted} strokeWidth={1.5} />
        <Text style={styles.emptyTitle}>{e.title}</Text>
        <Text style={styles.emptySub}>{e.sub}</Text>
        <Button
          title={e.cta}
          variant="outline"
          onPress={() => navigation.navigate('MainTabs', { screen: 'ExploreTab' })}
          style={styles.emptyBtn}
        />
      </View>
    );
  }

  if (kind === 'saved') {
    return (
      <View style={styles.list}>
        {trips.map((trip, index) => (
          <ExploreTripCard
            key={trip._id}
            trip={trip}
            index={index}
            onPress={() =>
              navigation.navigate('TripDetail', { tripId: trip._id, title: trip.title })
            }
          />
        ))}
      </View>
    );
  }

  return (
    <View style={styles.list}>
      {trips.map((row) => {
        const lb = row.ledgerBooking;
        // What cancelling needs, for device-ledger trips and server-only ones alike.
        const target = {
          ledgerId: lb?._id,
          serverId: lb ? lb.backendId : row._id,
          startDate: lb ? lb.startDate : row.travelDate,
          status: lb ? lb.status : row.bookingStatus,
          trip: row.trip,
        };
        const cancelled =
          target.status === 'cancelled' || cancelling.cancelledIds.has(target.serverId);
        const booking = cancelled ? { ...row, status: 'refunded', cancelled: true } : row;
        return (
          <BookedTripCard
            key={booking._id}
            booking={booking}
            onPress={() => navigation.navigate('Invoice', { booking })}
          >
            {booking.ledgerBooking && !booking.cancelled ? (
              <TripRewardActions
                booking={booking.ledgerBooking}
                onDemoComplete={demoTools ? () => demoComplete(booking.ledgerBooking) : undefined}
                onPostReel={() =>
                  navigation.navigate('PostReel', { bookingId: booking.ledgerBooking._id })
                }
              />
            ) : null}
            {/* Finished trips (server-backed) can be rated: stars + a note for the agency. */}
            {booking.ledgerBooking?.status === 'completed' && booking.ledgerBooking.backendId ? (
              <RateTripRow
                rating={ratings[booking.ledgerBooking.backendId]}
                onPress={() =>
                  setRating({
                    bookingId: booking.ledgerBooking.backendId,
                    tripName: booking.trip?.title || booking.trip?.name,
                    agencyName: booking.trip?.agency?.name || booking.ledgerBooking.agency?.name,
                    ...(ratings[booking.ledgerBooking.backendId] || {}),
                  })
                }
              />
            ) : null}
            {cancelling.canCancel(target) ? (
              <Pressable
                onPress={() => cancelling.cancel(target)}
                disabled={Boolean(cancelling.busy)}
                accessibilityRole="button"
                style={styles.cancelRow}
              >
                {cancelling.busy === (target.ledgerId || target.serverId) ? (
                  <ActivityIndicator color={colors.error} />
                ) : (
                  <Text style={styles.cancelText}>Cancel booking</Text>
                )}
              </Pressable>
            ) : null}
          </BookedTripCard>
        );
      })}
      <RateTripSheet target={rating} onClose={() => setRating(null)} onSaved={remember} />
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    loader: { gap: SPACING.md, marginVertical: SPACING.md },
    list: { gap: SPACING.md },
    cancelRow: {
      marginTop: SPACING.sm,
      paddingVertical: SPACING.sm,
      alignItems: 'center',
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.divider,
    },
    cancelText: { ...FONTS.semibold, fontSize: 14, color: colors.error },
    empty: { alignItems: 'center', paddingVertical: SPACING.xl, gap: SPACING.xs },
    emptyTitle: {
      ...FONTS.bold,
      fontSize: 18,
      lineHeight: 23,
      color: colors.ink,
      marginTop: SPACING.sm,
    },
    emptySub: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      textAlign: 'center',
      maxWidth: 280,
    },
    emptyBtn: { marginTop: SPACING.md, paddingHorizontal: SPACING.xl },
  });
}
