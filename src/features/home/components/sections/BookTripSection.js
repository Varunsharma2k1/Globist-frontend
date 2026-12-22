import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Search } from 'lucide-react-native';
import PressableScale from '../../../../components/PressableScale';
import { useTheme } from '../../../../hooks/useTheme';
import DestinationChips from '../../../tripSearch/components/DestinationChips';
import { useTripCatalog } from '../../../tripSearch/hooks/useTripCatalog';
import { popularDestinations } from '../../../tripSearch/utils/tripSearch';
import SectionTitle from './SectionTitle';
import { PAD, T } from './layout';

/**
 * "Book a trip", right under the carousel: the shortest way to a booking.
 * The search bar opens the trip search with the keyboard up; a place chip
 * ("Manali 4") opens that place's trips. From there it's the trip page, then
 * Book now.
 *
 * Chips come from the trip catalogue already on the phone, so they show
 * with the first frame, and a place shows only when it has trips.
 */
export default function BookTripSection({ onSearch, onPickPlace }) {
  const { colors } = useTheme();
  const { trips } = useTripCatalog();
  const destinations = useMemo(() => popularDestinations(trips), [trips]);

  return (
    <View>
      <SectionTitle title="Book a trip" />
      <PressableScale
        onPress={onSearch}
        scaleTo={0.98}
        style={[styles.search, { backgroundColor: colors.home.quiet }]}
        accessibilityRole="button"
        accessibilityLabel="Search trips by place"
      >
        <Search size={18} color={colors.textMuted} />
        <Text
          style={[T.subtitle, styles.placeholder, { color: colors.textMuted }]}
          numberOfLines={1}
        >
          Where do you want to go?
        </Text>
      </PressableScale>
      <DestinationChips
        destinations={destinations}
        onPick={onPickPlace}
        scroll
        inset={PAD}
        style={styles.chips}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 50,
    marginHorizontal: PAD,
    paddingHorizontal: 16,
    borderRadius: 16,
  },
  placeholder: { flex: 1 },
  chips: { marginTop: 12 },
});
