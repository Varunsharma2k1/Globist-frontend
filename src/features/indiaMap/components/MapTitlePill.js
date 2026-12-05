import React from 'react';
import { Text, Pressable, StyleSheet } from 'react-native';
import { FONTS, RADIUS, SPACING } from '../../../theme';
import { MAP_THEME } from '../config/mapTheme';
import { STATE_BY_ID } from '../geo/mapGeometry';
import { HUB_BY_STATE } from '../../regionHub/utils/hubStyle';

/**
 * The map's title: "Across India", or the selected state, which becomes a
 * button that opens its Region Hub (every state has one).
 */
export default function MapTitlePill({ selectedState, onOpenHub }) {
  const hubKey = selectedState ? HUB_BY_STATE[selectedState] : null;
  const name = selectedState ? STATE_BY_ID[selectedState]?.name : 'Across India';
  const subtitle = hubKey ? 'Open state guide ›' : 'Tap a state to see trending places';
  return (
    <Pressable
      style={styles.pill}
      disabled={!hubKey}
      onPress={() => onOpenHub(hubKey, name)}
      accessibilityRole={hubKey ? 'button' : undefined}
    >
      <Text style={styles.title}>{name}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    backgroundColor: MAP_THEME.buttonBackground,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: MAP_THEME.bubble.border,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    alignItems: 'center',
  },
  title: { ...FONTS.heading, fontSize: 14, lineHeight: 19, color: MAP_THEME.buttonText },
  subtitle: { ...FONTS.body, fontSize: 12, lineHeight: 16, color: MAP_THEME.sheetMuted },
});
