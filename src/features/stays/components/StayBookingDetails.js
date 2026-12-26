import React from 'react';
import { View, Text } from 'react-native';
import { CalendarCheck, CalendarX, MapPin } from 'lucide-react-native';
import { prettyDay } from '../../../api/stays';
import { cap } from '../utils/stayForm';
import { DateCell, Row, Divider } from './stayBookingParts';

/** What's booked: check-in/out days and times, room, counts, address, house rules. */
export default function StayBookingDetails({ b, styles, colors }) {
  const stay = b.stay || {};
  return (
    <View style={styles.sheet}>
      <View style={styles.dates}>
        <DateCell
          icon={<CalendarCheck size={16} color={colors.textMuted} />}
          label="CHECK-IN"
          day={prettyDay(b.checkIn)}
          time={stay.checkInTime ? `from ${stay.checkInTime}` : null}
          styles={styles}
        />
        <View style={styles.datesDivider} />
        <DateCell
          icon={<CalendarX size={16} color={colors.textMuted} />}
          label="CHECK-OUT"
          day={prettyDay(b.checkOut)}
          time={stay.checkOutTime ? `by ${stay.checkOutTime}` : null}
          styles={styles}
        />
      </View>
      <Divider styles={styles} />
      <Row label="Room" value={b.roomName || cap(b.roomKind || '')} styles={styles} />
      <Row
        label={b.roomKind === 'dorm' ? 'Beds' : 'Rooms'}
        value={String(b.units)}
        styles={styles}
      />
      <Row label="Guests" value={String(b.guests)} styles={styles} />
      <Row label="Nights" value={String(b.nights)} styles={styles} />
      {stay.address || stay.location ? (
        <>
          <Divider styles={styles} />
          <View style={styles.addr}>
            <MapPin size={16} color={colors.textMuted} style={{ marginTop: 2 }} />
            <Text style={[styles.body, { flex: 1 }]}>
              {[stay.address, stay.location].filter(Boolean).join('\n')}
            </Text>
          </View>
        </>
      ) : null}
      {stay.houseRules ? (
        <>
          <Divider styles={styles} />
          <Text style={styles.sectionLabel}>HOUSE RULES</Text>
          <Text style={styles.body}>{stay.houseRules}</Text>
        </>
      ) : null}
    </View>
  );
}
