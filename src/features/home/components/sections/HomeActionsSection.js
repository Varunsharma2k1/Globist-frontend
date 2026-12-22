import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Clapperboard, Users, ShieldCheck, Compass } from 'lucide-react-native';
import { STATE_COUNT, UT_COUNT } from '../../../../data/indiaStates';
import SectionTitle from './SectionTitle';
import HomeMapCard from './HomeMapCard';
import ActionTile from './ActionTile';
import { PAD, GAP } from './layout';

/** "Everything you can do here": the live map, then a 2×2 grid of features. */
export default function HomeActionsSection({ stats, go }) {
  return (
    <View>
      <SectionTitle title="Everything you can do here" subtitle="Tap any card to try it." />
      <HomeMapCard stats={stats} onPress={go.map} />
      <View style={styles.grid}>
        <View style={styles.row}>
          <ActionTile
            icon={Clapperboard}
            tint="purple"
            title="Watch tapes"
            subtitle="Real trips, real people"
            onPress={go.tapes}
          />
          <ActionTile
            icon={Users}
            tint="blue"
            title="Plan with friends"
            subtitle="Shortlist, vote, go"
            onPress={go.plans}
          />
        </View>
        <View style={styles.row}>
          <ActionTile
            icon={ShieldCheck}
            tint="green"
            title="Book verified trips"
            subtitle="Checked operators only"
            onPress={go.searchTrips}
          />
          <ActionTile
            icon={Compass}
            tint="amber"
            title={`Explore ${STATE_COUNT} states & ${UT_COUNT} UTs`}
            subtitle="Guides, events and spots"
            onPress={go.explore}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { paddingHorizontal: PAD, marginTop: GAP, gap: GAP },
  row: { flexDirection: 'row', gap: GAP },
});
