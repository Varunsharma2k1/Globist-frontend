import React, { useMemo, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import Skeleton from '../../../components/Skeleton';
import FadeIn from '../../../components/FadeIn';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../../hooks/useTheme';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import Button from '../../../components/Button';
import KeyboardAwareScrollView from '../../../components/KeyboardAwareScrollView';
import { SPACING, LAYOUT } from '../../../theme';
import { useAgencyProfile } from '../hooks/useAgencyProfile';
import { useOpenProfile } from '../../../hooks/useOpenProfile';
import { useAgencyReels } from '../hooks/useAgencyReels';
import { splitTrips } from '../utils/agencyProfile';
import AgencyHero from '../components/AgencyHero';
import AgencyAbout from '../components/AgencyAbout';
import AgencyTrips from '../components/AgencyTrips';
import AgencyTabs from '../components/AgencyTabs';
import AgencyTapesGrid from '../components/AgencyTapesGrid';
import AgencyRatings from '../../ratings/components/AgencyRatings';

/**
 * Public profile of a travel agency: photo header, verified status, rating,
 * short note and a Message button, then Instagram-style tabs: Trips
 * (upcoming + organised), Tapes (grid of traveller tapes from verified
 * bookings) and Reviews (star ratings from finished trips; the agency can
 * reply). The owner gets an
 * Edit button that opens their business profile (AgencySetup). Data lives in useAgencyProfile.
 */
export default function AgencyProfileScreen({ route, navigation }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { agency: routeAgency } = route.params || {};
  const base = useMemo(() => routeAgency || {}, [routeAgency]);
  const { agency, trips, loading, canEdit } = useAgencyProfile(base);
  const openProfile = useOpenProfile();
  const reels = useAgencyReels(base);
  const [tab, setTab] = useState('trips');
  const { requireAuth } = useRequireAuth(navigation);
  const { upcoming, others } = useMemo(() => splitTrips(trips), [trips]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView
        contentContainerStyle={{ paddingBottom: SPACING.xl + insets.bottom }}
        showsVerticalScrollIndicator={false}
      >
        <AgencyHero
          agency={agency}
          imageType={trips[0]?.imageType}
          onBack={() => navigation.goBack()}
          // Owners edit their business profile on the server.
          onEdit={canEdit ? () => navigation.navigate('AgencySetup') : undefined}
        />
        <View style={[styles.content, styles.headerBody]}>
          <AgencyAbout agency={agency} tapesCount={reels.length} />
          {agency._id && !canEdit && (
            <Button
              title="Message agency"
              variant="outline"
              onPress={() => {
                const params = { agencyId: agency._id, title: agency.name };
                if (requireAuth({ name: 'ChatThread', params }))
                  navigation.navigate('ChatThread', params);
              }}
              style={{ marginBottom: SPACING.xs }}
            />
          )}
        </View>

        <AgencyTabs active={tab} onChange={setTab} />

        {tab === 'trips' && (
          <View style={[styles.content, styles.tabBody]}>
            {loading ? (
              <View style={styles.loader}>
                <Skeleton width="100%" height={120} />
                <Skeleton width="100%" height={120} />
              </View>
            ) : (
              <FadeIn>
                <AgencyTrips
                  upcoming={upcoming}
                  others={others}
                  onOpenTrip={(trip) =>
                    navigation.navigate('TripDetail', { tripId: trip._id, title: trip.title })
                  }
                />
              </FadeIn>
            )}
          </View>
        )}

        {tab === 'tapes' && (
          <View style={styles.tabBodyFlush}>
            <AgencyTapesGrid
              agencyName={agency.name}
              reels={reels}
              onOpenReel={(startIndex) => navigation.navigate('ReelViewer', { reels, startIndex })}
            />
          </View>
        )}

        {tab === 'reviews' && (
          <View style={[styles.content, styles.tabBody]}>
            {/* Only travellers who finished a trip with this agency can review it. */}
            <AgencyRatings
              agencyId={agency?._id}
              agencyName={agency?.name}
              isOwner={canEdit}
              onOpenUser={openProfile}
            />
          </View>
        )}
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: SPACING.lg,
    width: '100%',
    maxWidth: LAYOUT.contentMaxWidth,
    alignSelf: 'center',
  },
  loader: { gap: SPACING.md, marginVertical: SPACING.lg },
  headerBody: { paddingTop: SPACING.sm },
  tabBody: { paddingTop: SPACING.md },
  tabBodyFlush: { paddingTop: 2 },
});
