import React from 'react';
import MyTripsView from '../../profile/components/MyTripsView';

/**
 * Old "My stays" route (stay notifications, the booked popup): stays now live
 * in My bookings, so this opens it on the Stays tab.
 */
export default function MyStaysScreen({ navigation }) {
  return <MyTripsView navigation={navigation} initialTab="stays" />;
}
