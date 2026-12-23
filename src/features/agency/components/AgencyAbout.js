import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Phone, Globe, Clapperboard } from 'lucide-react-native';
import VerifiedBadge from '../../../components/VerifiedBadge';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, RADIUS, FONTS } from '../../../theme';

/** Verified status, short note and contact lines. (Star ratings removed: see tape-based trust.) */
export default function AgencyAbout({ agency, tapesCount = 0 }) {
  const { colors, typography } = useTheme();
  const styles = getStyles(colors);
  const kinds = agency.kinds?.length ? agency.kinds : ['trips'];
  const trips = kinds.includes('trips');
  const stays = kinds.includes('stays');
  const note =
    agency.about ||
    (agency.isVerified
      ? `Verified by TripTape. This ${
          stays && !trips
            ? 'host has been checked and approved to list their stay'
            : 'business has been checked and approved to run trips'
        } on the app.`
      : 'This business hasn’t added a description yet.');

  return (
    <View style={styles.section}>
      <View style={styles.statsRow}>
        {/* Trust = real customer tapes from verified bookings (no star ratings). */}
        <View style={styles.stat}>
          <View style={styles.tapesValue}>
            <Clapperboard size={16} color={colors.ink} />
            <Text style={styles.tapesNumber}>{tapesCount}</Text>
          </View>
          <Text style={styles.statLabel}>
            {tapesCount === 1 ? 'Traveller tape' : 'Traveller tapes'}
          </Text>
        </View>
        {agency.isVerified ? (
          <View style={styles.stat}>
            <VerifiedBadge size={18} label />
            <Text style={styles.statLabel}>Checked by TripTape</Text>
          </View>
        ) : null}
      </View>

      <Text style={typography.h3}>About</Text>
      <Text style={styles.note}>{note}</Text>

      {agency.phone ? (
        <View style={styles.contactRow}>
          <Phone size={14} color={colors.textMuted} />
          <Text style={styles.contact}>{agency.phone}</Text>
        </View>
      ) : null}
      {agency.website ? (
        <View style={styles.contactRow}>
          <Globe size={14} color={colors.textMuted} />
          <Text style={styles.contact}>{agency.website}</Text>
        </View>
      ) : null}
    </View>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    section: { marginBottom: SPACING.lg },
    statsRow: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      padding: SPACING.md,
      marginBottom: SPACING.lg,
      borderRadius: RADIUS.md,
      backgroundColor: colors.surfaceMuted,
    },
    stat: { alignItems: 'center', gap: 4 },
    tapesValue: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    tapesNumber: { ...FONTS.bold, fontSize: 18, lineHeight: 23, color: colors.ink },
    statLabel: { ...FONTS.body, fontSize: 12, lineHeight: 16, color: colors.textMuted },
    note: {
      ...FONTS.body,
      fontSize: 14,
      lineHeight: 22,
      color: colors.text,
      marginTop: SPACING.xs,
    },
    contactRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: SPACING.sm },
    contact: { ...FONTS.body, fontSize: 14, lineHeight: 19, color: colors.text },
  });
}
