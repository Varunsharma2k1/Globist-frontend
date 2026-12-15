import React, { useState } from 'react';
import { View, FlatList, ScrollView, Text, Pressable, StyleSheet } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { TYPE } from '../../../theme/typography';
import { STATES, LIVE_REGION_KEYS } from '../../../data/indiaStates';
import { useRegionSection } from '../../regionHub/hooks/useRegionSection';
import { HubError } from '../../regionHub/components/HubSkeleton';
import OperatorCard from '../components/sections/OperatorCard';
import { PAD, T } from '../components/sections/layout';

const REGIONS = LIVE_REGION_KEYS.map((key) => ({
  key,
  name: STATES.find((s) => s.key === key)?.name || key,
}));

/** The operators of one region, paged (remounted per region so state resets). */
function OperatorList({ regionKey, header, onOpen }) {
  const { colors } = useTheme();
  const { items, loading, error, loadMore, retry } = useRegionSection(regionKey, 'agencies');
  return (
    <FlatList
      data={loading ? [] : items}
      keyExtractor={(a) => String(a._id)}
      renderItem={({ item, index }) => (
        <OperatorCard agency={item} index={index} onPress={onOpen} />
      )}
      ListHeaderComponent={header}
      contentContainerStyle={styles.list}
      onEndReached={loadMore}
      onEndReachedThreshold={0.6}
      showsVerticalScrollIndicator={false}
      ListEmptyComponent={
        loading ? (
          <View style={styles.skels}>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} width="100%" height={84} radius={22} />
            ))}
          </View>
        ) : error ? (
          <HubError onRetry={retry} topInset={0} />
        ) : (
          <Text style={[styles.note, { color: colors.textMuted }]}>
            No operators here yet. Check back soon.
          </Text>
        )
      }
    />
  );
}

/**
 * "Book verified trips" (from Home): only checked operators, by live region.
 * Tap one to see their trips and book.
 */
export default function VerifiedTripsScreen({ navigation }) {
  const { colors } = useTheme();
  const [region, setRegion] = useState(REGIONS[0].key);

  const header = (
    <View style={styles.top}>
      <Text style={[TYPE.section, { color: colors.heading }]}>Book verified trips</Text>
      <View style={styles.trust}>
        <ShieldCheck size={16} color={colors.success} strokeWidth={2.4} />
        <Text style={[T.subtitle, styles.trustText, { color: colors.textMuted }]}>
          Every operator here is checked by TripTape
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.chipBar}
        contentContainerStyle={styles.chips}
      >
        {REGIONS.map((r) => {
          const on = r.key === region;
          return (
            <Pressable
              key={r.key}
              onPress={() => setRegion(r.key)}
              style={[styles.chip, { backgroundColor: on ? colors.heading : colors.surfaceMuted }]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={[T.button, { color: on ? colors.background : colors.heading }]}>
                {r.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="" onBack={navigation.goBack} />
      <OperatorList
        key={region}
        regionKey={region}
        header={header}
        onOpen={(a) => navigation.push('AgencyProfile', { agency: a })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { paddingHorizontal: PAD, paddingBottom: 40, gap: 12 },
  top: { paddingTop: 4, marginBottom: 8 },
  trust: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  trustText: { flexShrink: 1 },
  chipBar: { marginHorizontal: -PAD, marginTop: 18, marginBottom: 12 },
  chips: { paddingHorizontal: PAD, gap: 8 },
  chip: { paddingHorizontal: 16, height: 36, borderRadius: 18, justifyContent: 'center' },
  skels: { gap: 12 },
  note: { ...T.subtitle, textAlign: 'center', marginTop: 40 },
});
