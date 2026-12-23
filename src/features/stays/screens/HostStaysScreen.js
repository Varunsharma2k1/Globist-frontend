import React, { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable, RefreshControl, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Image } from 'expo-image';
import { BedDouble, Plus } from 'lucide-react-native';
import Header from '../../../components/Header';
import Skeleton from '../../../components/Skeleton';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { getMyStays } from '../../../api/stays';
import { apiMessage } from '../../../api/agencyPortal';
import { absoluteMediaUrl } from '../../../utils/mediaUrl';
import EmptyNote from '../../regionHub/components/EmptyNote';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { cap, inr } from '../utils/stayForm';

const STATUS = { live: 'Live', draft: 'Draft', paused: 'Paused' };

/**
 * A stays business's property (one per business; older accounts may still
 * have more), opening its editor. "+" only shows while there's none yet.
 */
export default function HostStaysScreen({ navigation }) {
  const { colors } = useTheme();
  const [stays, setStays] = useState(null);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setStays(await getMyStays());
      setError(null);
    } catch (e) {
      setError(apiMessage(e));
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const add = (
    <Pressable
      onPress={() => navigation.navigate('StayEditor')}
      hitSlop={10}
      accessibilityLabel="Add a property"
    >
      <Plus size={22} color={colors.ink} />
    </Pressable>
  );

  const row = ({ item: s }) => (
    <Pressable
      onPress={() => navigation.navigate('StayEditor', { stayId: s._id })}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.surfaceMuted },
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`${s.name}, ${STATUS[s.status]}. Edit`}
    >
      <View style={[styles.photo, { backgroundColor: colors.surface }]}>
        {s.photos?.[0] ? (
          <Image
            transition={200}
            source={absoluteMediaUrl(s.photos[0])}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
          />
        ) : (
          <BedDouble size={22} color={colors.textMuted} />
        )}
      </View>
      <View style={styles.copy}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {s.name}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
          {[
            cap(s.kind),
            s.region?.name || s.location,
            s.startingPrice ? `from ${inr(s.startingPrice)}` : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]}>
          {`${STATUS[s.status] || s.status} · ${s.upcomingBookings} upcoming ${s.upcomingBookings === 1 ? 'booking' : 'bookings'}`}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Header
        title={stays && stays.length > 1 ? 'My properties' : 'My property'}
        onBack={() => navigation.goBack()}
        rightElement={stays && !stays.length ? add : undefined}
      />
      {error && !stays ? (
        <EmptyNote text={error} />
      ) : !stays ? (
        <View style={styles.list}>
          {[0, 1].map((i) => (
            <Skeleton key={i} width="100%" height={84} style={styles.gap} />
          ))}
        </View>
      ) : (
        <FlatList
          // Render a few screens of rows, not the default 21 (smoother on Android).
          initialNumToRender={4}
          windowSize={7}
          data={stays}
          keyExtractor={(s) => s._id}
          renderItem={row}
          contentContainerStyle={styles.list}
          ItemSeparatorComponent={() => <View style={styles.gap} />}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={async () => {
                setRefreshing(true);
                await load();
                setRefreshing(false);
              }}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <EmptyNote text="No property yet. Add your hostel or stay: rooms, beds and prices by the night." />
              <Button title="Add a property" onPress={() => navigation.navigate('StayEditor')} />
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: { padding: SPACING.md + 4, paddingBottom: SPACING.xxl },
  gap: { height: 10 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm + 2,
    borderRadius: RADIUS.md,
  },
  pressed: { opacity: 0.7 },
  photo: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.sm,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: { flex: 1, marginLeft: SPACING.md },
  name: { ...FONTS.semibold, fontSize: 16 },
  meta: { ...FONTS.body, fontSize: 13, marginTop: 2 },
  empty: { gap: SPACING.md },
});
