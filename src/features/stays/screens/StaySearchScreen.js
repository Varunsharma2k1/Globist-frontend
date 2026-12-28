import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Search, X, BedDouble } from 'lucide-react-native';
import Header from '../../../components/Header';
import Input from '../../../components/Input';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { useFocusAfterTransition } from '../../../hooks/useFocusAfterTransition';
import { getStayPlaces } from '../../../api/stays';
import EmptyNote from '../../regionHub/components/EmptyNote';
import SoonCard from '../../regionHub/components/SoonCard';
import DestinationChips from '../../tripSearch/components/DestinationChips';
import { SPACING, RADIUS, FONTS, LAYOUT } from '../../../theme';
import { useStaySearch } from '../hooks/useStaySearch';
import StayCard from '../components/StayCard';

const FILTERS = [
  { key: '', label: 'All stays' },
  { key: 'dorm', label: 'Dorm beds' },
  { key: 'private', label: 'Private rooms' },
];

/**
 * "Hostels & stays": every live stay across India, cheapest first. Search by
 * place or name, filter dorm beds / private rooms, scroll for more. With no
 * search, place chips ("Manali 3") narrow it in one tap.
 * Params: { query?, focus? } (focus = keyboard up once slid in, from Home's search bar).
 */
export default function StaySearchScreen({ navigation, route }) {
  const { colors } = useTheme();
  const [query, setQuery] = useState(route.params?.query || '');
  const [room, setRoom] = useState('');
  const [places, setPlaces] = useState([]);
  const s = useStaySearch(query, room);
  // From Home's search bar: keyboard up once the screen has slid in.
  const inputRef = useFocusAfterTransition(navigation, Boolean(route.params?.focus));

  useEffect(() => {
    getStayPlaces()
      .then(setPlaces)
      .catch(() => {}); // chips are optional
  }, []);

  const open = useCallback(
    (stay) => navigation.navigate('Stay', { stayId: stay.id }),
    [navigation]
  );

  const header = (
    <View>
      {!query.trim() && places.length ? (
        <DestinationChips destinations={places} onPick={setQuery} style={styles.places} />
      ) : null}
      {s.items?.length ? (
        <Text style={[styles.count, { color: colors.textMuted }]}>
          {query.trim() ? `Stays matching “${query.trim()}”` : 'Cheapest first'}
        </Text>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Hostels & stays" onBack={navigation.goBack} />
      <View style={styles.top}>
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder="Search a place or stay, e.g. Manali"
          leftIcon={<Search size={17} color={colors.textMuted} />}
          rightIcon={query ? <X size={16} color={colors.textMuted} /> : null}
          onRightIconPress={query ? () => setQuery('') : undefined}
          inputRef={inputRef}
          returnKeyType="search"
          autoCorrect={false}
          style={styles.input}
        />
        <View style={styles.filters}>
          {FILTERS.map((f) => {
            const on = room === f.key;
            return (
              <Pressable
                key={f.key || 'all'}
                onPress={() => setRoom(f.key)}
                style={[
                  styles.filter,
                  {
                    backgroundColor: on ? colors.ink : colors.surfaceMuted,
                  },
                ]}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
              >
                <Text style={[styles.filterText, { color: on ? colors.inkContrast : colors.text }]}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {s.error && !s.items ? (
        <Pressable onPress={s.retry} style={styles.pad} accessibilityRole="button">
          <EmptyNote text="Couldn’t load stays. Tap to retry." />
        </Pressable>
      ) : !s.items ? (
        <View style={styles.pad}>
          {[0, 1].map((i) => (
            <View key={i} style={styles.skel}>
              <Skeleton width="100%" height={190} radius={RADIUS.lg} />
              <Skeleton width="60%" height={18} style={styles.skLine} />
              <Skeleton width="40%" height={14} style={styles.skLine} />
            </View>
          ))}
        </View>
      ) : (
        <Animated.View entering={FadeIn.duration(220)} style={styles.flex}>
          <FlatList
            // Render ~3 screens of rows, not the default 21 (smoother on Android).
            initialNumToRender={4}
            windowSize={7}
            data={s.items}
            keyExtractor={(x) => x.id}
            renderItem={({ item }) => <StayCard stay={item} onPress={open} />}
            ListHeaderComponent={header}
            contentContainerStyle={styles.list}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            onEndReached={s.loadMore}
            onEndReachedThreshold={0.6}
            refreshControl={
              <RefreshControl
                refreshing={s.refreshing}
                onRefresh={s.refresh}
                tintColor={colors.ink}
              />
            }
            ListFooterComponent={
              s.loadingMore ? (
                <ActivityIndicator style={styles.more} color={colors.textMuted} />
              ) : null
            }
            ListEmptyComponent={
              <SoonCard
                icon={BedDouble}
                text={
                  query.trim()
                    ? `Stays in “${query.trim()}” will be live here soon. Try a nearby place meanwhile.`
                    : 'Hostels and stays will be live here soon.'
                }
              />
            }
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  top: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.sm },
  input: { marginBottom: 0 },
  filters: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
  filter: { borderRadius: RADIUS.pill, paddingHorizontal: 14, paddingVertical: 8 },
  filterText: { ...FONTS.semibold, fontSize: 13 },
  list: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xxl,
    width: '100%',
    maxWidth: LAYOUT.contentMaxWidth,
    alignSelf: 'center',
  },
  places: { marginBottom: SPACING.md },
  count: { ...FONTS.semibold, fontSize: 12, marginBottom: SPACING.sm, letterSpacing: 0.3 },
  pad: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
  skel: { marginBottom: SPACING.lg },
  skLine: { marginTop: 10 },
  more: { paddingVertical: SPACING.md },
});
