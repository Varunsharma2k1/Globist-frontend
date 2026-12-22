import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { PAD, T } from '../../home/components/sections/layout';

export const BOOK_BAR_HEIGHT = 80; // + the bottom safe area

/**
 * Pinned to the bottom of an item's page: "Book a trip to Shimla", which
 * lists every trip to that place. With no trips there yet it says so
 * plainly instead of leading to an empty list.
 *
 * @param {string} place - "Shimla" (or the state, for items with no place)
 * @param {number} tripCount - trips to that place; null while unknown
 */
export default function BookTripBar({ place, tripCount, onPress }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  if (tripCount === null || !place) return null;

  return (
    <View
      style={[
        styles.bar,
        {
          height: BOOK_BAR_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom,
          backgroundColor: colors.surface,
          borderTopColor: colors.divider,
        },
      ]}
    >
      {tripCount > 0 ? (
        <Button title={`Book a trip to ${place}`} onPress={onPress} />
      ) : (
        <Text style={[T.subtitle, styles.none, { color: colors.textMuted }]}>
          {`No trips to ${place} yet`}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    paddingHorizontal: PAD,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  none: { textAlign: 'center' },
});
