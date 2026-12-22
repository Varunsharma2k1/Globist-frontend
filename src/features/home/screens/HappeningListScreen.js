import React, { useState } from 'react';
import { View, FlatList, Text, ScrollView, Pressable, StyleSheet } from 'react-native';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import HappeningRow from '../components/sections/HappeningRow';
import { PAD, T } from '../components/sections/layout';
import { useHappeningList } from '../../happening/hooks/useHappeningList';
import { openHappening } from '../../happening/utils/openHappening';

const FILTERS = [
  { kind: null, label: 'All' },
  { kind: 'event', label: 'Events' },
  { kind: 'weather', label: 'Weather' },
  { kind: 'road', label: 'Roads' },
];

/**
 * "See all" for Home's Happening now: every state's items as readable rows
 * (kind and when, title, the one-line summary, place), filterable by kind.
 * Each row opens the item's own page with dates, trips and tips.
 */
export default function HappeningListScreen({ navigation }) {
  const { colors } = useTheme();
  const [kind, setKind] = useState(null);
  const { items, loading, failed, loadMore, retry } = useHappeningList(kind);

  let empty;
  if (loading) {
    empty = (
      <View style={styles.skeletons}>
        {[0, 1, 2, 3, 4].map((i) => (
          <Skeleton key={i} width="100%" height={84} radius={20} />
        ))}
      </View>
    );
  } else if (failed) {
    empty = (
      <Pressable onPress={retry} accessibilityRole="button" style={styles.note}>
        <Text style={[T.subtitle, styles.noteText, { color: colors.textMuted }]}>
          Couldn’t load. Tap to retry
        </Text>
      </Pressable>
    );
  } else {
    empty = (
      <Text style={[T.subtitle, styles.noteText, styles.note, { color: colors.textMuted }]}>
        Nothing here right now.
      </Text>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Happening now" onBack={navigation.goBack} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filters}
      >
        {FILTERS.map((filter) => {
          const active = filter.kind === kind;
          return (
            <Pressable
              key={filter.label}
              onPress={() => setKind(filter.kind)}
              style={[styles.chip, { backgroundColor: active ? colors.ink : colors.surfaceMuted }]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
            >
              <Text style={[styles.chipText, { color: active ? colors.inkContrast : colors.text }]}>
                {filter.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      <FlatList
        data={loading ? [] : items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <HappeningRow item={item} onPress={() => openHappening(navigation, item)} />
        )}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={
          <Text style={[T.meta, styles.intro, { color: colors.textMuted }]}>
            Events, weather and road news across India. Tap one for dates, trips and tips.
          </Text>
        }
        ListEmptyComponent={empty}
        contentContainerStyle={styles.list}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        initialNumToRender={8}
        windowSize={7}
      />
    </View>
  );
}

const Separator = () => <View style={styles.separator} />;

const styles = StyleSheet.create({
  container: { flex: 1 },
  filterBar: { flexGrow: 0 },
  filters: { gap: 8, paddingHorizontal: PAD, paddingVertical: 10 },
  chip: { paddingHorizontal: 16, paddingVertical: 7, borderRadius: 999 },
  chipText: { ...FONTS.semibold, fontSize: 14, lineHeight: 19 },
  list: { paddingHorizontal: PAD, paddingBottom: 40 },
  intro: { marginTop: 6, marginBottom: 18 },
  separator: { height: 18 },
  skeletons: { gap: 18 },
  note: { marginTop: 40, minHeight: 44 },
  noteText: { textAlign: 'center' },
});
