import React, { useCallback, useState } from 'react';
import { View, FlatList, StyleSheet, useWindowDimensions } from 'react-native';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING } from '../../../theme';
import { useRegionSection } from '../hooks/useRegionSection';
import { useHubActions } from '../hooks/useHubActions';
import { TapeCard } from '../components/TapesRail';
import PackageRow from '../components/PackageRow';
import HappeningList from '../components/HappeningList';
import OperatorsList from '../components/OperatorsList';
import ItemSheet from '../components/ItemSheet';
import { HubError } from '../components/HubSkeleton';
import SpotRow from '../components/SpotRow';
import EmptyNote from '../components/EmptyNote';

const GAP = 8;

/**
 * "See all" for one hub section. Params: { regionKey, section, title }.
 * Tapes show as a 3-column grid; everything else as rows.
 */
export default function RegionSectionListScreen({ navigation, route }) {
  const { regionKey, section, title } = route.params || {};
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { items, loading, error, loadMore, retry } = useRegionSection(regionKey, section);
  const actions = useHubActions(navigation, { key: regionKey });
  const [item, setItem] = useState(null);

  const isTapes = section === 'tapes';
  const tapeW = Math.floor((width - SPACING.md * 2 - GAP * 2) / 3);

  const renderItem = useCallback(
    ({ item: x, index }) => {
      switch (section) {
        case 'tapes':
          return (
            <TapeCard tape={x} width={tapeW} onPress={() => actions.openTapes(items, index)} />
          );
        case 'packages':
          return <PackageRow trip={x} onPress={actions.openTrip} />;
        case 'spots':
          return <SpotRow spot={x} index={index} onPress={() => actions.openSpot(x.key)} />;
        case 'agencies':
          return <OperatorsList agencies={[x]} total={0} onOpen={actions.openAgency} />;
        default:
          return <HappeningList items={[x]} onOpen={setItem} regionKey={regionKey} />;
      }
    },
    [section, tapeW, actions, items, regionKey]
  );

  const body = () => {
    if (error && !items.length) return <HubError onRetry={retry} topInset={0} />;
    if (loading)
      return (
        <View style={styles.pad}>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} width="100%" height={isTapes ? 200 : 96} style={styles.skel} />
          ))}
        </View>
      );
    return (
      <FlatList
        key={isTapes ? 'grid' : 'list'}
        data={items}
        numColumns={isTapes ? 3 : 1}
        columnWrapperStyle={isTapes ? { gap: GAP } : undefined}
        keyExtractor={(x) => String(x._id || x.key || x.slug)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: isTapes ? GAP : 10 }} />}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        ListEmptyComponent={<EmptyNote text="Nothing here yet. Check back soon." />}
        removeClippedSubviews
      />
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header title={title} onBack={navigation.goBack} />
      {body()}
      <ItemSheet
        item={item}
        regionKey={regionKey}
        onClose={() => setItem(null)}
        onOpenSpot={(k) => {
          setItem(null);
          actions.openSpot(k);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  pad: { padding: SPACING.md },
  skel: { marginBottom: 12 },
  list: { padding: SPACING.md, paddingBottom: SPACING.xxl },
});
