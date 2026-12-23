import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { Map, Clapperboard, MessageSquareText, BedDouble } from 'lucide-react-native';
import { useTheme } from '../../../hooks/useTheme';
import { useReducedMotion } from '../../../theme/apple';
import { SPACING, FONTS } from '../../../theme';

export const AGENCY_TABS = [
  { key: 'trips', label: 'Trips', Icon: Map },
  { key: 'tapes', label: 'Tapes', Icon: Clapperboard },
  { key: 'reviews', label: 'Reviews', Icon: MessageSquareText },
];

/**
 * The tabs a business's page shows: Trips for agencies, Stay for a stays
 * business (its property), both for a business that runs both; Tapes and
 * Reviews for everyone.
 */
export function tabsFor(kinds) {
  const [trips, tapes, reviews] = AGENCY_TABS;
  return [
    ...(kinds.includes('trips') ? [trips] : []),
    ...(kinds.includes('stays') ? [{ key: 'stay', label: 'Stay', Icon: BedDouble }] : []),
    tapes,
    reviews,
  ];
}

// Same feel as the community page's Hot / New / Top switch.
const SPRING = { stiffness: 280, damping: 26, mass: 0.8 };
const LINE = 0.7; // underline width, as a share of the tab

/**
 * Instagram-style tab bar: icon + label, with a gold underline that slides
 * to the tapped tab (spring; instant with Reduce Motion). Pass `tabs` to reuse it.
 */
export default function AgencyTabs({ active, onChange, tabs = AGENCY_TABS }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const reduceMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    tabs.findIndex((t) => t.key === active)
  );
  const tabW = width / tabs.length;
  const x = useSharedValue(0);

  useEffect(() => {
    if (!tabW) return;
    const to = index * tabW + (tabW * (1 - LINE)) / 2;
    x.value = reduceMotion ? to : withSpring(to, SPRING);
  }, [index, tabW, reduceMotion, x]);

  const lineStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      style={styles.bar}
      accessibilityRole="tablist"
      onLayout={(e) => {
        const w = e.nativeEvent.layout.width;
        if (!width) x.value = index * (w / tabs.length) + ((w / tabs.length) * (1 - LINE)) / 2;
        setWidth(w);
      }}
    >
      {tabs.map(({ key, label, Icon }) => {
        const selected = key === active;
        const color = selected ? colors.ink : colors.textMuted;
        return (
          <Pressable
            key={key}
            style={styles.tab}
            onPress={() => {
              if (!selected) onChange(key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={label}
          >
            <Icon size={18} color={color} strokeWidth={selected ? 2.4 : 2} />
            <Text style={[styles.label, { color }, selected && styles.labelActive]}>{label}</Text>
          </Pressable>
        );
      })}
      {tabW ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.line, { width: tabW * LINE }, lineStyle]}
        />
      ) : null}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    bar: {
      flexDirection: 'row',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
      marginTop: SPACING.sm,
    },
    tab: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: SPACING.sm + 4,
    },
    label: { ...FONTS.semibold, fontSize: 14, lineHeight: 19 },
    labelActive: { ...FONTS.bold },
    line: {
      position: 'absolute',
      left: 0,
      bottom: 0,
      height: 2,
      borderRadius: 1,
      backgroundColor: colors.accent,
    },
  });
}
