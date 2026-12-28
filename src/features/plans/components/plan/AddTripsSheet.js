import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  ActivityIndicator,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { Search, Plus, Check } from 'lucide-react-native';
import BottomSheet from '../../../../components/BottomSheet';
import { useTheme } from '../../../../hooks/useTheme';
import { FONTS, SPACING, RADIUS } from '../../../../theme';
import { WRITING_INPUT } from '../../../../components/writingInput';
import { useTripCatalog } from '../../../tripSearch/hooks/useTripCatalog';
import { searchTrips } from '../../../tripSearch/utils/tripSearch';
import PackageRow from '../../../regionHub/components/PackageRow';
import { addPlanItem } from '../../../../api/plans';
import { tapSelect } from '../../../../utils/haptics';

const SHOWN = 40;

/**
 * Add trips to the plan's shortlist without leaving it: search every live
 * trip (from the copy already on the phone, so it's instant), trips in the
 * plan's region first, and tap + to add. Each one added carries my vote.
 */
export default function AddTripsSheet({ visible, plan, onClose, onAdded }) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  const { trips, loading, failed, retry } = useTripCatalog();
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState({}); // tripId -> 'adding' | 'added' | 'error'

  const onList = useMemo(
    () => new Set((plan?.items || []).map((i) => String(i.trip?._id))),
    [plan?.items]
  );
  const full = (plan?.items?.length || 0) >= (plan?.limits?.items || Infinity);
  const regionKey = plan?.region?.key;

  const results = useMemo(() => {
    let list = searchTrips(trips, query);
    if (!query.trim() && regionKey) {
      // This plan's region first.
      const here = (t) => (t.region?.key === regionKey ? 0 : 1);
      list = [...list].sort((a, b) => here(a) - here(b));
    }
    return list.slice(0, SHOWN);
  }, [trips, query, regionKey]);

  const add = async (trip) => {
    const id = String(trip._id);
    if (onList.has(id) || busy[id] === 'adding' || busy[id] === 'added') return;
    tapSelect();
    setBusy((b) => ({ ...b, [id]: 'adding' }));
    try {
      await addPlanItem(plan._id, id);
      setBusy((b) => ({ ...b, [id]: 'added' }));
      onAdded?.();
    } catch {
      setBusy((b) => ({ ...b, [id]: 'error' }));
    }
  };

  const renderItem = ({ item }) => {
    const id = String(item._id);
    const state = onList.has(id) ? 'added' : busy[id];
    const disabled = state === 'added' || (full && state !== 'added');
    return (
      <PackageRow
        trip={item}
        onPress={add}
        right={
          <Pressable
            onPress={() => add(item)}
            disabled={disabled || state === 'adding'}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={state === 'added' ? 'On the shortlist' : `Add ${item.title}`}
            style={[
              styles.add,
              state === 'added'
                ? { backgroundColor: colors.ink }
                : { borderColor: colors.divider, borderWidth: 1 },
              full && state !== 'added' && styles.dim,
            ]}
          >
            {state === 'adding' ? (
              <ActivityIndicator size="small" color={colors.ink} />
            ) : state === 'added' ? (
              <Check size={18} color={colors.inkContrast} strokeWidth={2.6} />
            ) : (
              <Plus
                size={18}
                color={state === 'error' ? colors.error : colors.ink}
                strokeWidth={2.4}
              />
            )}
          </Pressable>
        }
      />
    );
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} avoidKeyboard maxHeight={0.88}>
      <View style={[styles.wrap, { height: height * 0.8 }]}>
        <Text style={[styles.title, { color: colors.heading }]}>Add trips to the shortlist</Text>
        <Text style={[styles.sub, { color: colors.textMuted }]}>
          {full
            ? 'The shortlist is full. Remove one to add another.'
            : 'Each trip you add gets your vote. Your crew can vote too.'}
        </Text>
        <View style={[styles.search, { backgroundColor: colors.surfaceMuted }]}>
          <Search size={18} color={colors.textMuted} />
          <TextInput
            {...WRITING_INPUT}
            value={query}
            onChangeText={setQuery}
            placeholder="Search places or trips"
            placeholderTextColor={colors.textMuted}
            style={[styles.input, { color: colors.text }]}
            returnKeyType="search"
          />
        </View>
        {loading && !trips.length ? (
          <ActivityIndicator style={styles.center} color={colors.ink} />
        ) : failed && !trips.length ? (
          <Pressable onPress={retry} style={styles.center}>
            <Text style={[styles.sub, { color: colors.textMuted }]}>
              Couldn’t load trips. Tap to try again.
            </Text>
          </Pressable>
        ) : (
          <FlatList
            data={results}
            keyExtractor={(t) => String(t._id)}
            renderItem={renderItem}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            initialNumToRender={8}
            ListEmptyComponent={
              <Text style={[styles.sub, styles.empty, { color: colors.textMuted }]}>
                No trips match “{query}”.
              </Text>
            }
          />
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: SPACING.md + 4 },
  title: { ...FONTS.heading, fontSize: 18, marginTop: SPACING.xs },
  sub: { ...FONTS.body, fontSize: 13, lineHeight: 18, marginTop: 2 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    height: 44,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  input: { flex: 1, ...FONTS.body, fontSize: 14, paddingVertical: 0 },
  add: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.sm,
    alignSelf: 'center',
  },
  dim: { opacity: 0.35 },
  center: { marginTop: SPACING.xl, alignItems: 'center' },
  empty: { textAlign: 'center', marginTop: SPACING.xl },
});
