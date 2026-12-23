import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { getStayTapes } from '../../../api/stays';
import { useTheme } from '../../../hooks/useTheme';
import TapesRail from '../../regionHub/components/TapesRail';
import { SPACING, FONTS } from '../../../theme';

/**
 * "Tapes from guests" on a stay's page: videos by travellers who stayed here
 * (each tagged from a finished stay booking, so every one is genuine). Hidden
 * until there's at least one. Bleeds to the screen edges like other rails.
 */
export default function StayGuestTapes({ stayId, navigation, inset }) {
  const { colors } = useTheme();
  const [tapes, setTapes] = useState([]);

  useEffect(() => {
    if (!stayId) return undefined;
    let alive = true;
    getStayTapes(stayId)
      .then((list) => alive && setTapes(list))
      .catch(() => {}); // optional section: the page works without it
    return () => {
      alive = false;
    };
  }, [stayId]);

  if (!tapes.length) return null;
  return (
    <View style={{ marginHorizontal: -inset }}>
      <Text style={[styles.section, { color: colors.heading, marginHorizontal: inset }]}>
        Tapes from guests
      </Text>
      <TapesRail
        tapes={tapes}
        onOpen={(startIndex) => navigation.push('ReelViewer', { reels: tapes, startIndex })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { ...FONTS.heading, fontSize: 18, marginTop: SPACING.lg, marginBottom: SPACING.sm },
});
