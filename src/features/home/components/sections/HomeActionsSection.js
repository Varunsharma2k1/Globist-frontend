import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Clapperboard, Users, ShieldCheck, Compass } from 'lucide-react-native';
import ActionTile from './ActionTile';
import { PAD, GAP } from './layout';

/** The 2×2 grid of what the app does (no heading; the live map card sits further down Home). */
export default function HomeActionsSection({ go }) {
  return (
    <View>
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
            title="Explore states"
            subtitle="Guides and events"
            onPress={go.explore}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { paddingHorizontal: PAD, gap: GAP },
  row: { flexDirection: 'row', gap: GAP },
});
