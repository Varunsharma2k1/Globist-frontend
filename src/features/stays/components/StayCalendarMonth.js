import React, { memo } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { FONTS, SPACING } from '../../../theme';
import { monthCells, monthTitle } from '../utils/stayDates';

/**
 * One month of the dates picker. Each night shows whether it's free: sold
 * out is struck through, a dot means only a few beds/rooms are left.
 * Check-in and check-out are filled circles, the nights between a band.
 */
function StayCalendarMonth({ month, cell, nights, checkIn, checkOut, window, onPick }) {
  const { colors } = useTheme();
  const cells = monthCells(month.year, month.month);
  while (cells.length % 7) cells.push(null);

  return (
    <View style={styles.month}>
      <Text style={[styles.title, { color: colors.heading }]}>{monthTitle(month)}</Text>
      <View style={styles.grid}>
        {cells.map((day, i) => {
          if (!day) return <View key={`b${i}`} style={{ width: cell, height: cell }} />;
          const outside = day < window.first || day > window.last;
          const night = nights[day];
          const soldOut = Boolean(night?.soldOut);
          const few = !soldOut && night && night.left > 0 && night.left <= 2;
          const isEnd = day === checkIn || day === checkOut;
          const inRange = checkIn && checkOut && day > checkIn && day < checkOut;
          const band = checkOut && (inRange || (isEnd && checkIn !== checkOut));
          const textColor = isEnd
            ? colors.inkContrast
            : outside || soldOut
              ? colors.textMuted
              : colors.text;
          return (
            <Pressable
              key={day}
              disabled={outside}
              onPress={() => onPick(day)}
              style={{ width: cell, height: cell }}
              accessibilityRole="button"
              accessibilityState={{ selected: isEnd, disabled: outside }}
              accessibilityLabel={`${day}${soldOut ? ', sold out' : few ? ', few left' : ''}`}
            >
              {band ? (
                <View
                  style={[
                    styles.band,
                    { backgroundColor: colors.surfaceMuted },
                    day === checkIn && styles.bandStart,
                    day === checkOut && styles.bandEnd,
                  ]}
                />
              ) : null}
              <View
                style={[
                  styles.dot,
                  { width: cell - 6, height: cell - 6, borderRadius: (cell - 6) / 2 },
                  isEnd && { backgroundColor: colors.ink },
                ]}
              >
                <Text
                  style={[
                    styles.num,
                    { color: textColor, opacity: outside ? 0.4 : 1 },
                    soldOut && !isEnd && styles.struck,
                  ]}
                >
                  {Number(day.slice(8))}
                </Text>
                {few && !isEnd ? (
                  <View style={[styles.few, { backgroundColor: colors.accent }]} />
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default memo(StayCalendarMonth);

const styles = StyleSheet.create({
  month: { marginBottom: SPACING.lg },
  title: { ...FONTS.heading, fontSize: 16, marginBottom: SPACING.sm, marginLeft: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  band: { position: 'absolute', top: 3, bottom: 3, left: 0, right: 0 },
  bandStart: { left: '50%' },
  bandEnd: { right: '50%' },
  dot: { margin: 3, alignItems: 'center', justifyContent: 'center' },
  num: { ...FONTS.semibold, fontSize: 15 },
  struck: { textDecorationLine: 'line-through', ...FONTS.body },
  few: { position: 'absolute', bottom: 5, width: 4, height: 4, borderRadius: 2 },
});
