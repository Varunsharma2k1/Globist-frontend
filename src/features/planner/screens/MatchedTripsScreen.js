import React, { useCallback, useEffect, useState } from 'react';
import { View, Text, SectionList, Pressable, StyleSheet } from 'react-native';
import { Plus, Info } from 'lucide-react-native';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { useRequireAuth } from '../../../hooks/useRequireAuth';
import { FONTS, SPACING, RADIUS } from '../../../theme';
import { matchTrips } from '../../../api/tripMatch';
import PackageRow from '../../regionHub/components/PackageRow';
import EmptyNote from '../../regionHub/components/EmptyNote';
import { HubError } from '../../regionHub/components/HubSkeleton';
import AddToPlanSheet from '../../plans/components/AddToPlanSheet';
import { summary } from '../utils/plan';

/**
 * Results of the planner. Params: { params, whenLabel, regionName }.
 * Each trip can go straight to its page or into a group plan's shortlist.
 */
export default function MatchedTripsScreen({ navigation, route }) {
  const { params, whenLabel, regionName } = route.params || {};
  const { colors } = useTheme();
  const { requireAuth } = useRequireAuth(navigation);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [adding, setAdding] = useState(null);

  useEffect(() => {
    let on = true;
    setError(null);
    matchTrips(params)
      .then((d) => on && setData(d))
      .catch((e) => on && setError(e));
    return () => {
      on = false;
    };
  }, [params, attempt]);

  const openTrip = useCallback(
    (t) => navigation.push('TripDetail', { tripId: t._id, title: t.title }),
    [navigation]
  );
  const add = (t) => requireAuth(null) && setAdding(t);

  const sections = data
    ? [
        { key: 'm', title: null, data: data.matches },
        { key: 'c', title: data.closest.length ? 'Closest options' : null, data: data.closest },
      ].filter((s) => s.data.length)
    : [];

  const renderItem = ({ item, section }) => (
    <View>
      <PackageRow
        trip={item}
        onPress={openTrip}
        right={
          <Pressable
            onPress={() => add(item)}
            hitSlop={8}
            style={({ pressed }) => [
              styles.add,
              { borderColor: colors.divider },
              pressed && { opacity: 0.6 },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Add ${item.title} to a plan`}
          >
            <Plus size={18} color={colors.ink} strokeWidth={2.4} />
          </Pressable>
        }
      />
      {section.key === 'c' && item.match?.gaps?.length ? (
        <Text style={[styles.gap, { color: colors.textMuted }]}>
          {item.match.gaps.join('  ·  ')}
        </Text>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title={regionName ? `${regionName} trips` : 'Matching trips'}
        onBack={navigation.goBack}
      />
      {error && !data ? (
        <HubError onRetry={() => setAttempt((n) => n + 1)} topInset={0} />
      ) : !data ? (
        <View style={styles.pad}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} width="100%" height={104} style={styles.skel} />
          ))}
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(t) => String(t._id)}
          renderItem={renderItem}
          renderSectionHeader={({ section }) =>
            section.title ? (
              <Text style={[styles.sectionTitle, { color: colors.heading }]}>{section.title}</Text>
            ) : null
          }
          stickySectionHeadersEnabled={false}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View>
              <Text style={[styles.summary, { color: colors.textMuted }]}>
                {summary(params, whenLabel)}
              </Text>
              {data.note ? (
                <View style={[styles.note, { backgroundColor: colors.surfaceMuted }]}>
                  <Info size={15} color={colors.textMuted} />
                  <Text style={[styles.noteText, { color: colors.text }]}>{data.note}</Text>
                </View>
              ) : null}
            </View>
          }
          ListEmptyComponent={<EmptyNote text="Try wider dates, a higher budget or fewer vibes." />}
        />
      )}
      {adding ? (
        <AddToPlanSheet
          trip={adding}
          context={params}
          region={params?.region && regionName ? { key: params.region, name: regionName } : null}
          onClose={() => setAdding(null)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { padding: SPACING.md },
  skel: { marginBottom: 12 },
  list: { paddingHorizontal: SPACING.md + 4, paddingBottom: SPACING.xxl },
  summary: { ...FONTS.semibold, fontSize: 13, marginTop: SPACING.md },
  note: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    padding: SPACING.md - 4,
    borderRadius: RADIUS.md - 4,
    marginTop: SPACING.md - 4,
    marginBottom: SPACING.sm,
  },
  noteText: { ...FONTS.body, fontSize: 13.5, flex: 1, lineHeight: 19 },
  sectionTitle: { ...FONTS.heading, fontSize: 17, marginTop: SPACING.lg, marginBottom: SPACING.xs },
  gap: {
    ...FONTS.body,
    fontSize: 12.5,
    marginLeft: 88 + SPACING.md - 2,
    marginTop: -4,
    marginBottom: 6,
  },
  add: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginLeft: SPACING.sm,
  },
});
