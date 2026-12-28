import React, { useEffect, useRef, useState } from 'react';
import { View, Text, Pressable, Animated, StyleSheet } from 'react-native';
import { Briefcase, BedDouble } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS } from '../../../theme';

export const BOOKING_TABS = [
  { key: 'trips', label: 'Trips', Icon: Briefcase },
  { key: 'stays', label: 'Stays', Icon: BedDouble },
];
const INNER = 4;

/** My bookings: Trips | Stays. The highlight glides under the picked side (native driver). */
export default function BookingsSwitch({ value, onChange, style }) {
  const { colors } = useTheme();
  const [w, setW] = useState(0);
  const x = useRef(new Animated.Value(0)).current;
  const half = w ? (w - INNER * 2) / 2 : 0;

  useEffect(() => {
    Animated.spring(x, {
      toValue: value === 'stays' ? half : 0,
      useNativeDriver: true,
      bounciness: 0,
      speed: 16,
    }).start();
  }, [value, half, x]);

  return (
    <View
      style={[styles.switch, { backgroundColor: colors.home.quiet }, style]}
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      accessibilityRole="tablist"
    >
      {half ? (
        <Animated.View
          style={[
            styles.thumb,
            { width: half, backgroundColor: colors.background, transform: [{ translateX: x }] },
          ]}
        />
      ) : null}
      {BOOKING_TABS.map(({ key, label, Icon }) => {
        const on = key === value;
        const tint = on ? colors.heading : colors.textMuted;
        return (
          <Pressable
            key={key}
            onPress={() => onChange(key)}
            style={styles.seg}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
          >
            <Icon size={16} color={tint} />
            <Text style={[styles.label, { color: tint }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  switch: { flexDirection: 'row', padding: INNER, borderRadius: 16 },
  thumb: {
    position: 'absolute',
    top: INNER,
    bottom: INNER,
    left: INNER,
    borderRadius: 12,
    shadowColor: '#1B1030',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  seg: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
  },
  label: { ...FONTS.semibold, fontSize: 14 },
});
