import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, ScrollView, RefreshControl, StyleSheet } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING, LAYOUT } from '../../../theme';
import { ZONES } from '../../../data/indiaStates';
import { useRegionDirectory } from '../hooks/useRegionDirectory';
import ExploreSearchHeader from '../components/ExploreSearchHeader';
import ExploreLiveCard from '../components/ExploreLiveCard';
import ExploreStateTile from '../components/ExploreStateTile';
import ExploreTripsLink from '../components/ExploreTripsLink';
import { useTripCatalog } from '../../tripSearch/hooks/useTripCatalog';
import { countTrips } from '../../tripSearch/utils/tripSearch';
import FactsCarousel from '../../facts/components/FactsCarousel';
import { useTodaysFacts } from '../../facts/hooks/useTodaysFacts';

const pairs = (list) => {
  const out = [];
  for (let i = 0; i < list.length; i += 2) out.push(list.slice(i, i + 2));
  return out;
};

/**
 * Explore: every state and UT in India, each opening its Region Hub (news,
 * events, trending spots, tapes, communities; trips where we operate).
 * Live regions lead as photo cards; the rest follow by zone. The search
 * field filters the states as you type; a place with trips ("Manali") also
 * gets a row that opens its trips. "Did you know?" facts sit under the
 * search field (hidden while searching).
 */
export default function ExploreScreen({ navigation }) {
  const { colors } = useTheme();
  const [search, setSearch] = useState('');
  const { live, rest, matches, refreshing, refresh } = useRegionDirectory(search);
  const { trips } = useTripCatalog();
  const typed = search.trim();
  const tripCount = useMemo(() => countTrips(trips, typed), [trips, typed]);
  const facts = useTodaysFacts();

  const open = useCallback(
    (state) => navigation.navigate('RegionHub', { regionKey: state.key, name: state.name }),
    [navigation]
  );

  const label = (text, sub) => (
    <View style={styles.labelRow}>
      <Text style={[styles.label, { color: colors.textMuted }]}>{text}</Text>
      {sub ? <Text style={[styles.sub, { color: colors.textMuted }]}>{sub}</Text> : null}
    </View>
  );

  let n = 0; // running index: tile tints and a gentle staggered entrance
  const grid = (list) =>
    pairs(list).map((row) => (
      <View key={row[0].code} style={styles.row}>
        {row.map((s) => {
          const i = n++;
          return (
            <Animated.View
              key={s.code}
              style={styles.cell}
              entering={FadeInDown.delay(Math.min(i, 12) * 35).duration(320)}
            >
              <ExploreStateTile state={s} index={i} onPress={open} />
            </Animated.View>
          );
        })}
        {row.length === 1 ? <View style={styles.cell} /> : null}
      </View>
    ));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ExploreSearchHeader search={search} onChangeSearch={setSearch} />
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.ink} />
        }
      >
        {matches ? (
          <>
            <ExploreTripsLink
              query={typed}
              count={tripCount}
              onPress={() => navigation.navigate('TripSearch', { query: typed })}
            />
            {matches.length ? grid(matches) : null}
            {!matches.length && !tripCount ? (
              <Text style={[styles.empty, { color: colors.textMuted }]}>
                No state or trip matches “{typed}”.
              </Text>
            ) : null}
          </>
        ) : (
          <>
            {facts?.length ? (
              <View style={styles.facts}>
                <FactsCarousel
                  inset={0}
                  facts={facts}
                  onOpen={(f, index, list) =>
                    navigation.navigate('FactDetail', { facts: list, index })
                  }
                />
              </View>
            ) : null}
            {label('LIVE NOW', 'Trips and verified operators')}
            {pairs(live).map((row) => (
              <View key={row[0].code} style={styles.row}>
                {row.map((s) => (
                  <ExploreLiveCard key={s.code} state={s} onPress={open} />
                ))}
                {row.length === 1 ? <View style={styles.cell} /> : null}
              </View>
            ))}
            {ZONES.map((zone) => {
              const inZone = rest.filter((s) => s.zone === zone);
              if (!inZone.length) return null;
              return (
                <View key={zone}>
                  {label(
                    zone.toUpperCase(),
                    zone === ZONES[0] ? 'Guides and tapes · trips launching soon' : null
                  )}
                  {grid(inZone)}
                </View>
              );
            })}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl * 2,
    width: '100%',
    maxWidth: LAYOUT.contentMaxWidth,
    alignSelf: 'center',
  },
  facts: { marginTop: SPACING.md },
  labelRow: { marginTop: SPACING.lg, marginBottom: SPACING.sm + 2 },
  label: { ...FONTS.display, fontSize: 12, lineHeight: 16, letterSpacing: 1.4 },
  sub: { ...FONTS.semibold, fontSize: 12, marginTop: 2 },
  row: { flexDirection: 'row', gap: SPACING.sm + 2, marginBottom: SPACING.sm + 2 },
  cell: { flex: 1 },
  empty: { ...FONTS.body, fontSize: 15, textAlign: 'center', marginTop: SPACING.xl },
});
