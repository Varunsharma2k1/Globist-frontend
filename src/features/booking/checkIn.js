import * as Location from 'expo-location';
import { checkInBooking } from '../../api/trips';
import { checkInStay } from '../../api/stays';

/**
 * Trip-day check-in: asks for location only now (foreground, never in the
 * background), reads one position and sends it. Nothing is stored on the
 * phone. Returns { passed } or throws an Error with a readable message.
 */
export async function checkInNow(bookingId, kind = 'trip') {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (!perm.granted) {
    throw new Error('Allow location (just this once) to check in. You can do it in Settings.');
  }
  let pos;
  try {
    pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  } catch {
    throw new Error('Could not get your location. Turn on location and try again.');
  }
  try {
    const send = kind === 'stay' ? checkInStay : checkInBooking;
    const out = await send(bookingId, {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      mocked: pos.mocked === true,
    });
    return { passed: Boolean(out.checkin?.passed) };
  } catch (e) {
    throw new Error(e?.response?.data?.message || 'Could not check in. Try again.');
  }
}
