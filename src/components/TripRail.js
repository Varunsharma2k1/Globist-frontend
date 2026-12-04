import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import PackageCarouselCard from '../features/home/components/PackageCarouselCard';
import { useTheme } from '../hooks/useTheme';
import { SPACING, FONTS } from '../theme';

/**
 * A horizontal row of trip cards with a title — used wherever a screen would
 * otherwise just end ("You might also like", "More to explore", "Because you
 * watched …"), so there's always somewhere to go next.
 */
export default function TripRail({ title, subtitle, trips, onOpen, style }) {
  const { colors } = useTheme();
  if (!trips?.length) return null;
  return (
    <View style={[styles.wrap, style]}>
      <Text style={[styles.title, { color: colors.ink }]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>{subtitle}</Text>
      ) : null}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        style={styles.bleed}
      >
        {trips.map((trip) => (
          <PackageCarouselCard
            key={trip._id || trip.title}
            trip={trip}
            width={240}
            onPress={() => onOpen(trip)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: SPACING.lg },
  title: { ...FONTS.heading, fontSize: 18 },
  subtitle: { ...FONTS.body, fontSize: 14, marginTop: 2 },
  bleed: { marginHorizontal: -SPACING.lg, marginTop: SPACING.md },
  row: { paddingHorizontal: SPACING.lg, gap: SPACING.md },
});
