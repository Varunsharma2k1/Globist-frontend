import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  FlatList,
  Text,
  StyleSheet,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import Header from '../../../components/Header';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';
import { getHappening } from '../../../api/home';
import HappeningCard from '../components/sections/HappeningCard';
import { PAD, GAP } from '../components/sections/layout';

/** "See all" for Home's Happening now: every state's items, 2 columns, paged. */
export default function HappeningListScreen({ navigation }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const cardW = Math.floor((width - PAD * 2 - GAP) / 2);
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState(false);
  const busy = useRef(false);

  const load = useCallback(async (from) => {
    if (busy.current) return;
    busy.current = true;
    try {
      const page = await getHappening(from);
      setItems((prev) => (from ? [...prev, ...page.items] : page.items));
      setCursor(page.nextCursor);
      setDone(!page.nextCursor);
      setError(false);
    } catch {
      setError(true);
    } finally {
      busy.current = false;
    }
  }, []);

  useEffect(() => {
    load(null);
  }, [load]);

  const open = (item) =>
    navigation.navigate('RegionHub', { regionKey: item.regionKey, itemSlug: item.id });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title="Happening now" onBack={navigation.goBack} />
      <FlatList
        data={items}
        numColumns={2}
        keyExtractor={(i) => i.id}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <HappeningCard
            item={item}
            onPress={open}
            width={cardW}
            height={Math.round(cardW * 1.2)}
          />
        )}
        onEndReached={() => !done && cursor && load(cursor)}
        onEndReachedThreshold={0.6}
        initialNumToRender={6}
        windowSize={5}
        ListEmptyComponent={
          error ? (
            <Text style={[styles.note, { color: colors.textMuted }]} onPress={() => load(null)}>
              Couldn’t load. Tap to retry
            </Text>
          ) : (
            <ActivityIndicator style={styles.spinner} color={colors.textMuted} />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: PAD, gap: GAP },
  row: { gap: GAP },
  note: { ...FONTS.semibold, fontSize: 14, textAlign: 'center', marginTop: 40 },
  spinner: { marginTop: 40 },
});
