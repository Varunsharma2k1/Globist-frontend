import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { useNavigation } from '@react-navigation/native';
import { BedDouble } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import HubSection from '../../regionHub/components/HubSection';
import SoonCard from '../../regionHub/components/SoonCard';
import { useTheme } from '../../../hooks/useTheme';
import { getRegionStays } from '../../../api/stays';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { cap, inr } from '../utils/stayForm';

const W = 220;

/** "Hostels & stays" on a state's hub: live stays, cheapest first; "coming soon" when there are none. */
export default function HubStays({ regionKey, regionName }) {
  const { colors } = useTheme();
  const navigation = useNavigation();
  const [stays, setStays] = useState(null); // null = still loading

  useEffect(() => {
    let alive = true;
    getRegionStays(regionKey)
      .then((s) => alive && setStays(s))
      .catch(() => alive && setStays([])); // optional section: treat an error as none yet
    return () => {
      alive = false;
    };
  }, [regionKey]);

  if (!stays) return null; // loading: nothing yet, so the page doesn't jump
  if (!stays.length) {
    return (
      <HubSection
        title="Hostels & stays"
        subtitle={`Beds and rooms in ${regionName}, by the night`}
      >
        <SoonCard
          icon={BedDouble}
          text={`Hostels and stays in ${regionName} will be live here soon.`}
        />
      </HubSection>
    );
  }
  return (
    <HubSection
      title="Hostels & stays"
      subtitle={`Beds and rooms in ${regionName}, by the night`}
      onAction={() => navigation.navigate('StaySearch', { query: regionName })}
      bleed
    >
      <FlatList
        // A horizontal rail: build only what's near the screen (smoother on Android).
        initialNumToRender={4}
        windowSize={3}
        horizontal
        data={stays}
        keyExtractor={(s) => s.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.rail}
        renderItem={({ item: s }) => (
          <PressableScale
            onPress={() => navigation.navigate('Stay', { stayId: s.id })}
            scaleTo={0.97}
            style={styles.card}
            accessibilityRole="button"
            accessibilityLabel={`${s.name}, ${s.location}, from ${inr(s.startingPrice)} a night`}
          >
            <View style={[styles.photo, { backgroundColor: colors.surfaceMuted }]}>
              {s.photo ? (
                <Image
                  source={s.photo}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  transition={200}
                />
              ) : (
                <BedDouble size={26} color={colors.textMuted} />
              )}
            </View>
            <Text style={[styles.name, { color: colors.heading }]} numberOfLines={1}>
              {s.name}
            </Text>
            <Text style={[styles.meta, { color: colors.textMuted }]} numberOfLines={1}>
              {`${cap(s.kind)} · ${s.location}`}
            </Text>
            <Text style={[styles.price, { color: colors.text }]}>
              {`${s.hasDorms ? 'Beds' : 'Rooms'} from ${inr(s.startingPrice)}`}
              <Text style={[styles.meta, { color: colors.textMuted }]}> / night</Text>
            </Text>
          </PressableScale>
        )}
      />
    </HubSection>
  );
}

const styles = StyleSheet.create({
  rail: { paddingHorizontal: SPACING.md + 4, gap: SPACING.md },
  card: { width: W },
  photo: {
    width: W,
    height: 140,
    borderRadius: RADIUS.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { ...FONTS.semibold, fontSize: 15, marginTop: SPACING.sm },
  meta: { ...FONTS.body, fontSize: 12, marginTop: 2 },
  price: { ...FONTS.semibold, fontSize: 14, marginTop: 4 },
});
