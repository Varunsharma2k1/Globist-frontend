import React from 'react';
import { Text, Pressable, StyleSheet } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import StarInput from './StarInput';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';

/** Bottom of a completed trip in My Trips: "Rate your trip", or your stars (tap to edit). */
export default function RateTripRow({ rating, onPress }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  return (
    <Pressable
      onPress={onPress}
      style={styles.row}
      accessibilityRole="button"
      accessibilityLabel={
        rating ? `You rated this trip ${rating.stars} stars. Edit` : 'Rate your trip'
      }
    >
      {rating ? (
        <>
          <Text style={styles.text}>You rated</Text>
          <StarInput value={rating.stars} size={16} gap={2} />
          <Text style={[styles.text, styles.edit]}>Edit</Text>
        </>
      ) : (
        <>
          <StarInput value={0} size={16} gap={2} />
          <Text style={[styles.text, styles.cta]}>Rate your trip</Text>
          <ChevronRight size={16} color={colors.textMuted} style={{ marginLeft: 'auto' }} />
        </>
      )}
    </Pressable>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: SPACING.sm,
      marginTop: SPACING.sm,
      paddingTop: SPACING.sm,
      borderTopWidth: 1,
      borderTopColor: colors.divider,
    },
    text: { ...FONTS.body, fontSize: 13, color: colors.textMuted },
    cta: { ...FONTS.semibold, color: colors.ink },
    edit: { marginLeft: 'auto', ...FONTS.semibold, color: colors.ink },
  });
}
