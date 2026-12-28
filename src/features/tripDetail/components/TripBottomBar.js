import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS, LAYOUT } from '../../../theme';

/** Price per person, the agency's struck-out "was" price (when higher) and GST note. */
export default function TripBottomBar({
  price,
  originalPrice,
  gstPercent,
  priceNote,
  onBookPress,
  whatsapp = false, // WhatsApp booking mode: chat with the agency, pay them directly
  bookingsOpen = true, // false until the agency's phone is verified
  agencyName,
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bottomBar, { height: 84 + insets.bottom, paddingBottom: insets.bottom }]}>
      <View style={styles.bottomBarInner}>
        <View style={styles.priceCol}>
          {Number.isFinite(price) && originalPrice > price ? (
            <Text style={styles.wasPrice}>
              ₹{originalPrice.toLocaleString()}{' '}
              <Text style={styles.save}>
                {Math.round(((originalPrice - price) / originalPrice) * 100)}% off
              </Text>
            </Text>
          ) : null}
          {Number.isFinite(price) ? (
            <Text style={styles.priceVal}>
              ₹{price.toLocaleString()}
              <Text style={styles.priceUnit}> / person</Text>
            </Text>
          ) : null}
          {priceNote || gstPercent ? (
            <Text style={styles.priceLabel} numberOfLines={1}>
              {[priceNote, gstPercent ? `+${gstPercent}% GST` : null].filter(Boolean).join(' · ')}
            </Text>
          ) : null}
          {whatsapp && bookingsOpen ? (
            <Text style={styles.priceLabel} numberOfLines={1}>
              You&apos;ll chat with {agencyName || 'the agency'} and pay them directly
            </Text>
          ) : null}
        </View>
        <Button
          title={!bookingsOpen ? 'Bookings open soon' : whatsapp ? 'Book on WhatsApp' : 'Book now'}
          onPress={bookingsOpen ? onBookPress : undefined}
          style={{ width: 170, opacity: bookingsOpen ? 1 : 0.5 }}
        />
      </View>
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    bottomBar: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      right: 0,
      height: 84,
      backgroundColor: colors.surface,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.divider,
      paddingHorizontal: SPACING.lg,
    },
    bottomBarInner: {
      flex: 1,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      width: '100%',
      maxWidth: LAYOUT.contentMaxWidth,
      alignSelf: 'center',
    },
    priceCol: { flexShrink: 1, marginRight: SPACING.sm },
    wasPrice: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      textDecorationLine: 'line-through',
    },
    save: { ...FONTS.semibold, color: colors.success, textDecorationLine: 'none' },
    priceLabel: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
      marginTop: 2,
    },
    priceVal: {
      ...FONTS.heading,
      fontSize: 18,
      lineHeight: 23,
      color: colors.ink,
    },
    priceUnit: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 19,
      color: colors.textMuted,
    },
  });
}
