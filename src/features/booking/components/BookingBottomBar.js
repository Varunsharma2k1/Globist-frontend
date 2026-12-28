import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../../components/Button';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS, LAYOUT } from '../../../theme';

export default function BookingBottomBar({
  totalPrice,
  loading,
  disabled,
  onConfirm,
  label = 'Book now',
  priceLabel = 'To pay',
}) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bottomBar, { height: 84 + insets.bottom, paddingBottom: insets.bottom }]}>
      <View style={styles.bottomBarInner}>
        <View>
          <Text style={styles.priceLabel}>{priceLabel}</Text>
          <Text style={styles.priceVal}>₹{totalPrice.toLocaleString()}</Text>
        </View>
        <Button
          title={loading ? 'Processing…' : label}
          onPress={onConfirm}
          loading={loading}
          style={{ width: 170, opacity: disabled ? 0.5 : 1 }}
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
      borderTopWidth: 1,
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
    priceLabel: {
      ...FONTS.body,
      fontSize: 12,
      lineHeight: 16,
      color: colors.textMuted,
    },
    priceVal: {
      ...FONTS.heading,
      fontSize: 18,
      lineHeight: 23,
      color: colors.ink,
    },
  });
}
