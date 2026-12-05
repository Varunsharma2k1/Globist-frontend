import React from 'react';
import { Text, TouchableOpacity, ScrollView, ActivityIndicator, StyleSheet } from 'react-native';
import { useTheme } from '../../../hooks/useTheme';
import { SPACING, FONTS } from '../../../theme';
import RegionCard from './RegionCard';
import SectionHeader from './SectionHeader';

export default function FeaturedRegionsSection({ regions, loading, navigation }) {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <>
      <SectionHeader title="Featured Regions">
        <TouchableOpacity onPress={() => navigation.navigate('ExploreTab')}>
          <Text style={styles.seeAll}>See All</Text>
        </TouchableOpacity>
      </SectionHeader>

      {loading ? (
        <ActivityIndicator color={colors.ink} style={{ marginVertical: SPACING.lg }} />
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalScroll}
        >
          {regions.map((region) => (
            <RegionCard
              key={region._id || region.name}
              region={region}
              // The region's hub page (happening now, spots, tapes, trips,
              // communities). Its "All operators" link opens Explore scoped here.
              onPress={() =>
                navigation.navigate('RegionHub', {
                  regionKey: region.key || region._id,
                  name: region.name,
                })
              }
            />
          ))}
        </ScrollView>
      )}
    </>
  );
}

function getStyles(colors) {
  return StyleSheet.create({
    seeAll: {
      ...FONTS.heading,
      fontSize: 14,
      lineHeight: 19,
      color: colors.ink,
    },
    horizontalScroll: {
      marginBottom: SPACING.lg,
      marginHorizontal: -SPACING.lg,
      paddingHorizontal: SPACING.lg,
    },
  });
}
