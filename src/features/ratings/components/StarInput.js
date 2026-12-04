import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Star } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';

/** Five tappable stars (or read-only when no onChange). */
export default function StarInput({ value = 0, onChange, size = 32, gap = 8 }) {
  const { colors } = useTheme();
  return (
    <View
      style={[styles.row, { gap }]}
      accessibilityRole={onChange ? 'adjustable' : 'text'}
      accessibilityLabel={`${value} of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const on = n <= value;
        const star = (
          <Star
            size={size}
            color={on ? colors.accent : colors.textMuted}
            fill={on ? colors.accent : 'transparent'}
            strokeWidth={1.6}
          />
        );
        return onChange ? (
          <Pressable
            key={n}
            onPress={() => onChange(n)}
            hitSlop={6}
            accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
          >
            {star}
          </Pressable>
        ) : (
          <View key={n}>{star}</View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' } });
