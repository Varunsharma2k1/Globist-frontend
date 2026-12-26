import React, { memo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { BedDouble, MapPin, Star } from 'lucide-react-native';
import PressableScale from '../../../components/PressableScale';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';
import { cap, inr } from '../utils/stayForm';

/** A stay in the "Hostels & stays" list: photo, name, place, rating, price from. */
function StayCard({ stay: s, onPress }) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={() => onPress(s)}
      scaleTo={0.98}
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
          <BedDouble size={30} color={colors.textMuted} />
        )}
        <View style={[styles.kind, { backgroundColor: colors.background }]}>
          <Text style={[styles.kindText, { color: colors.text }]}>{cap(s.kind)}</Text>
        </View>
      </View>
      <View style={styles.row}>
        <Text style={[styles.name, { color: colors.heading }]} numberOfLines={1}>
          {s.name}
        </Text>
        {s.rating > 0 ? (
          <View style={styles.rating}>
            <Star size={13} color={colors.accent} fill={colors.accent} />
            <Text style={[styles.meta, { color: colors.text }]}>{s.rating.toFixed(1)}</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.place}>
        <MapPin size={13} color={colors.textMuted} />
        <Text style={[styles.meta, { color: colors.textMuted, flex: 1 }]} numberOfLines={1}>
          {s.location}
        </Text>
      </View>
      <Text style={[styles.price, { color: colors.text }]}>
        {`${s.hasDorms ? 'Beds' : 'Rooms'} from ${inr(s.startingPrice)}`}
        <Text style={[styles.meta, { color: colors.textMuted }]}> / night</Text>
      </Text>
    </PressableScale>
  );
}

export default memo(StayCard);

const styles = StyleSheet.create({
  card: { marginBottom: SPACING.lg },
  photo: {
    height: 190,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kind: {
    position: 'absolute',
    top: 10,
    left: 10,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  kindText: { ...FONTS.semibold, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm, gap: SPACING.sm },
  name: { ...FONTS.heading, fontSize: 16, flex: 1 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  place: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  meta: { ...FONTS.body, fontSize: 13 },
  price: { ...FONTS.semibold, fontSize: 15, marginTop: 5 },
});
