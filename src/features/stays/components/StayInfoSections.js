import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { FileText, Sparkles, ScrollText, MapPin } from 'lucide-react-native';
import SoonCard from '../../regionHub/components/SoonCard';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

/** A titled block on a stay's page. */
export function StaySection({ title, children }) {
  const { colors } = useTheme();
  return (
    <>
      <Text style={[styles.section, { color: colors.heading }]} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </>
  );
}

/**
 * About and amenities, near the top of a stay's page. Every stay shows the
 * same sections; one the host hasn't filled says "coming soon" (as on place pages).
 */
export function StayAbout({ stay }) {
  const { colors } = useTheme();
  return (
    <>
      <StaySection title="About this stay">
        {stay.description ? (
          <Text style={[styles.body, { color: colors.text }]}>{stay.description}</Text>
        ) : (
          <SoonCard
            icon={FileText}
            text={`${stay.host.name} is writing about this place. It will be live here soon.`}
          />
        )}
      </StaySection>
      <StaySection title="Amenities">
        {stay.amenities.length ? (
          <View style={styles.chips}>
            {stay.amenities.map((a) => (
              <View key={a} style={[styles.chip, { backgroundColor: colors.surfaceMuted }]}>
                <Text style={[styles.chipText, { color: colors.text }]}>{a}</Text>
              </View>
            ))}
          </View>
        ) : (
          <SoonCard icon={Sparkles} text="The list of amenities will be live here soon." />
        )}
      </StaySection>
    </>
  );
}

/** House rules and where it is, at the bottom of a stay's page. */
export function StayRulesAndPlace({ stay }) {
  const { colors } = useTheme();
  return (
    <>
      <StaySection title="House rules">
        {stay.houseRules ? (
          <Text style={[styles.body, { color: colors.text }]}>{stay.houseRules}</Text>
        ) : (
          <SoonCard icon={ScrollText} text="House rules will be live here soon." />
        )}
      </StaySection>
      <StaySection title="Where it is">
        {stay.address ? (
          <Text style={[styles.body, { color: colors.text }]}>{stay.address}</Text>
        ) : (
          <SoonCard
            icon={MapPin}
            text={`The exact address in ${stay.location || 'town'} will be live here soon.`}
          />
        )}
      </StaySection>
    </>
  );
}

const styles = StyleSheet.create({
  section: { ...FONTS.heading, fontSize: 18, marginTop: SPACING.lg, marginBottom: SPACING.sm },
  body: { ...FONTS.body, fontSize: 15, lineHeight: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
  chip: { borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 6 },
  chipText: { ...FONTS.body, fontSize: 13 },
});
